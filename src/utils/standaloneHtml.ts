import {
  DEFAULT_APPS_SCRIPT_URL,
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_SHEET_ID,
  GOOGLE_SHEET_HEADERS,
  SCHOOL_LOGO_URL,
} from '../types';

export function buildStandaloneHtmlDocument(config?: {
  appsScriptUrl?: string;
  sheetId?: string;
  driveId?: string;
}): string {
  const defaultScriptUrl = (config?.appsScriptUrl || DEFAULT_APPS_SCRIPT_URL).replace(/"/g, '&quot;');
  const defaultSheetId = (config?.sheetId || DEFAULT_SHEET_ID).split('?')[0].replace(/"/g, '&quot;');
  const defaultDriveId = (config?.driveId || DEFAULT_DRIVE_FOLDER_ID).split('?')[0].replace(/"/g, '&quot;');
  const headersJson = JSON.stringify(GOOGLE_SHEET_HEADERS);

  return `<!doctype html>
<html lang="ms">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>BORANG PEMARKAHAN PERTANDINGAN KEBERSIHAN KELAS</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Noto+Sans+SC:wght@500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Public+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            navy: { 950: '#0b192c', 900: '#102542', 800: '#18365e', 700: '#1e3a5f', 100: '#e5edf7', 50: '#f2f6fb' },
            tealc: { 700: '#0f766e', 600: '#0d9488', 50: '#f0fdfa' },
            goldc: { 700: '#b45309', 600: '#d97706', 50: '#fffbeb' }
          },
          fontFamily: {
            display: ['Plus Jakarta Sans', 'Noto Sans SC', 'sans-serif'],
            sans: ['Public Sans', 'Noto Sans SC', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace']
          }
        }
      }
    };
  </script>
  <style>
    body {
      font-family: 'Public Sans', 'Noto Sans SC', sans-serif;
      background:
        radial-gradient(circle at 12% 8%, rgba(30, 58, 95, 0.08), transparent 42%),
        radial-gradient(circle at 88% 12%, rgba(13, 148, 136, 0.09), transparent 38%),
        #f3f6fb;
      min-height: 100vh;
    }
    .glass-stat {
      background: rgba(255, 255, 255, 0.78);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1px solid rgba(255, 255, 255, 0.92);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -12px rgba(16, 37, 66, 0.1);
    }
    .glass-surface {
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(10px);
      border: 1px solid rgba(226, 232, 240, 0.9);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03), 0 6px 20px -10px rgba(16, 37, 66, 0.08);
    }
    .tabular-nums { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body class="text-slate-900">
  <div id="toast-container" class="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"></div>

  <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
    <div class="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-3">
      <div class="flex items-center gap-3 min-w-0">
        <img src="${SCHOOL_LOGO_URL}" alt="Logo SJKC Chung Hua Bau" referrerpolicy="no-referrer" class="h-11 w-11 shrink-0 object-contain" onerror="this.style.display='none'" />
        <div class="min-w-0">
          <div class="font-display text-xs sm:text-sm font-bold text-navy-900 truncate">石隆门中华公学 · SJKC CHUNG HUA BAU</div>
          <div class="text-[11px] sm:text-xs text-slate-600 truncate">BORANG PEMARKAHAN PERTANDINGAN KEBERSIHAN KELAS</div>
        </div>
      </div>
      <nav class="hidden md:flex items-center gap-1 rounded-2xl bg-slate-100 p-1">
        <button data-tab="borang" class="tab-btn rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap">Borang</button>
        <button data-tab="dashboard" class="tab-btn rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap">Dashboard</button>
        <button data-tab="integrasi" class="tab-btn rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap">Google Sheet</button>
      </nav>
      <button onclick="handleGeneratePDF()" class="inline-flex min-h-[40px] items-center gap-2 rounded-2xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 whitespace-nowrap shrink-0">
        <i class="fa-solid fa-file-pdf"></i>
        <span>JANA PDF</span>
      </button>
    </div>
    <div class="flex md:hidden border-t border-slate-200/70 bg-white/95 px-2 py-1.5 gap-1">
      <button data-tab="borang" class="tab-btn flex-1 rounded-xl px-3 py-2 text-xs font-semibold">Borang</button>
      <button data-tab="dashboard" class="tab-btn flex-1 rounded-xl px-3 py-2 text-xs font-semibold">Dashboard</button>
      <button data-tab="integrasi" class="tab-btn flex-1 rounded-xl px-3 py-2 text-xs font-semibold">Google Sheet</button>
    </div>
  </header>

  <main class="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
    <div class="mb-6">
      <p class="text-xs font-semibold text-tealc-700">Tahun 2027 · 课室整洁比赛评分表格</p>
      <h1 class="mt-1 font-display text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-navy-900">
        BORANG PEMARKAHAN PERTANDINGAN KEBERSIHAN KELAS
      </h1>
    </div>

    <!-- TAB: BORANG -->
    <section id="panel-borang" class="space-y-6">
      <div id="kpi-grid" class="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4"></div>

      <div class="glass-surface rounded-2xl overflow-hidden">
        <div class="border-b border-slate-200 bg-white px-5 sm:px-8 pt-6 pb-5">
          <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <p class="text-xs font-semibold text-tealc-700">石隆门中华公学 · 课室整洁比赛评分表格</p>
              <h2 class="mt-0.5 font-display text-lg sm:text-xl font-bold text-navy-900">BORANG PEMARKAHAN PERTANDINGAN KEBERSIHAN KELAS</h2>
              <p class="text-xs text-slate-500 mt-0.5">Klik mana-mana petak untuk menaip markah terus (tekan Enter / anak panah untuk berpindah petak).</p>
            </div>
            <div class="flex flex-wrap gap-2 shrink-0">
              <button onclick="fillSample()" class="min-h-[42px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <i class="fa-solid fa-wand-magic-sparkles text-tealc-600 mr-1.5"></i>Isi Contoh
              </button>
              <button onclick="clearAllScores()" class="min-h-[42px] rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700">
                <i class="fa-solid fa-eraser mr-1.5"></i>Kosongkan
              </button>
            </div>
          </div>

          <div class="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-5 border-t border-slate-100">
            <div class="md:col-span-2">
              <label for="meta-program" class="block text-xs font-semibold text-slate-700 mb-1.5">Nama Program / Aktiviti (Nama Fail PDF)</label>
              <input id="meta-program" type="text" class="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-2 text-sm font-medium focus:bg-white focus:border-navy-700 focus:outline-none" />
            </div>
            <div>
              <label for="meta-minggu" class="block text-xs font-semibold text-slate-700 mb-1.5">周次 / Minggu</label>
              <input id="meta-minggu" type="text" class="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-2 text-sm font-medium focus:bg-white focus:border-navy-700 focus:outline-none" />
            </div>
            <div>
              <label for="meta-tarikh" class="block text-xs font-semibold text-slate-700 mb-1.5">日期 / Tarikh</label>
              <input id="meta-tarikh" type="date" class="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-2 text-sm font-medium focus:bg-white focus:border-navy-700 focus:outline-none" />
            </div>
          </div>
        </div>

        <div class="p-3 sm:p-5 bg-slate-50/50">
          <div class="overflow-x-auto rounded-2xl border-2 border-navy-900/90 bg-white">
            <table class="w-full min-w-[980px] border-collapse text-center">
              <thead>
                <tr class="bg-navy-900 text-white border-b-2 border-navy-900">
                  <th class="sticky left-0 z-20 bg-navy-900 px-4 py-4 border-r border-white/20 w-[86px]"><span class="block text-sm font-bold">班级</span><span class="block text-xs text-white/90 mt-1">Kelas</span></th>
                  <th class="px-2.5 py-4 border-r border-white/20 min-w-[114px]"><span class="block text-sm font-bold">地板</span><span class="block text-xs mt-1">Lantai</span><span class="block font-mono text-xs text-teal-200 mt-1">/30 (30%)</span></th>
                  <th class="px-2.5 py-4 border-r border-white/20 min-w-[114px]"><span class="block text-sm font-bold">白板</span><span class="block text-xs mt-1">Papan Putih</span><span class="block font-mono text-xs text-teal-200 mt-1">/10 (10%)</span></th>
                  <th class="px-2.5 py-4 border-r border-white/20 min-w-[114px]"><span class="block text-sm font-bold">桌椅</span><span class="block text-xs mt-1">Kerusi / Meja</span><span class="block font-mono text-xs text-teal-200 mt-1">/20 (20%)</span></th>
                  <th class="px-2.5 py-4 border-r border-white/20 min-w-[114px]"><span class="block text-sm font-bold">窗</span><span class="block text-xs mt-1">Tingkap</span><span class="block font-mono text-xs text-teal-200 mt-1">/10 (10%)</span></th>
                  <th class="px-2.5 py-4 border-r border-white/20 min-w-[114px]"><span class="block text-sm font-bold">垃圾桶</span><span class="block text-xs mt-1">Bakul Sampah</span><span class="block font-mono text-xs text-teal-200 mt-1">/10 (10%)</span></th>
                  <th class="px-2.5 py-4 border-r border-white/20 min-w-[114px]"><span class="block text-sm font-bold">布告栏</span><span class="block text-xs mt-1">Papan Kenyataan</span><span class="block font-mono text-xs text-teal-200 mt-1">/10 (10%)</span></th>
                  <th class="px-2.5 py-4 border-r border-white/20 min-w-[114px]"><span class="block text-sm font-bold">课室布置</span><span class="block text-xs mt-1">Hiasan Kelas</span><span class="block font-mono text-xs text-teal-200 mt-1">/10 (10%)</span></th>
                  <th class="px-3 py-4 border-r border-white/20 bg-navy-800 min-w-[132px]"><span class="block text-sm font-bold">总分</span><span class="block text-xs mt-1">Markah<br/>Keseluruhan</span><span class="block font-mono text-xs text-teal-200 mt-1">/100 (100%)</span></th>
                  <th class="px-3 py-4 bg-navy-800 min-w-[112px]"><span class="block text-sm font-bold">名次</span><span class="block text-xs mt-1">Kedudukan</span></th>
                </tr>
              </thead>
              <tbody id="full-table-body"></tbody>
              <tfoot id="full-table-foot"></tfoot>
            </table>
          </div>
        </div>

        <div class="border-t border-slate-200 bg-white px-5 sm:px-8 py-5">
          <div class="max-w-md">
            <label for="meta-guru" class="block text-xs font-semibold text-slate-700 mb-1.5">评分老师 / Nama Guru Penilai</label>
            <select id="meta-guru" class="w-full min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm font-semibold focus:bg-white focus:border-navy-700 focus:outline-none">
              <option value="">— Pilih Nama Guru Penilai —</option>
              <option value="CIKGU BONG KOK SIN">CIKGU BONG KOK SIN</option>
              <option value="CIKGU ALVYIAN SONIA ANAK JUDO">CIKGU ALVYIAN SONIA ANAK JUDO</option>
              <option value="CIKGU LIEW JOON LING">CIKGU LIEW JOON LING</option>
              <option value="CIKGU GOH LEE LING">CIKGU GOH LEE LING</option>
              <option value="CIKGU CHUA SIAW TING">CIKGU CHUA SIAW TING</option>
              <option value="CIKGU LEE TECK CHOO">CIKGU LEE TECK CHOO</option>
              <option value="CIKGU LIEW SHEAU TYUG">CIKGU LIEW SHEAU TYUG</option>
              <option value="USTAZAH NURFARAH IZZATI BINTI ZAINUDIN">USTAZAH NURFARAH IZZATI BINTI ZAINUDIN</option>
            </select>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-200 bg-slate-50/80 px-5 sm:px-8 py-5">
          <p id="form-footer-note" class="text-xs sm:text-sm text-slate-600"></p>
          <div class="flex flex-col sm:flex-row gap-2.5 shrink-0">
            <button onclick="handleSaveData()" class="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-navy-800/20 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 hover:bg-navy-50">
              <i class="fa-solid fa-database text-tealc-600"></i>Simpan Data
            </button>
            <button onclick="handleGeneratePDF()" class="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-navy-800">
              <i class="fa-solid fa-file-pdf"></i>JANA PDF
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- TAB: DASHBOARD -->
    <section id="panel-dashboard" class="hidden space-y-6">
      <div id="yearly-johan-card" class="glass-surface rounded-2xl overflow-hidden"></div>

      <div class="glass-surface rounded-2xl p-5 sm:p-6">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 class="font-display text-base sm:text-lg font-bold text-navy-900">Keputusan Terbaik Sesi Semasa</h2>
          <button onclick="syncFromGoogleSheet()" class="inline-flex min-h-[40px] items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-navy-50">
            <i class="fa-solid fa-rotate"></i>Segerak Google Sheet
          </button>
        </div>
        <div id="podium-grid" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>
      </div>

      <div class="glass-surface rounded-2xl p-5 sm:p-6">
        <h3 class="font-display text-base font-bold text-navy-900 mb-4">Perbandingan Markah Kelas</h3>
        <div id="chart-bars" class="space-y-2.5"></div>
      </div>

      <div class="glass-surface rounded-2xl overflow-hidden">
        <div class="p-5 sm:p-6 border-b border-slate-200">
          <h3 class="font-display text-base font-bold text-navy-900">Sejarah Rekod Disimpan</h3>
        </div>
        <div id="history-container" class="overflow-x-auto"></div>
      </div>
    </section>

    <!-- TAB: INTEGRASI -->
    <section id="panel-integrasi" class="hidden space-y-6">
      <div class="glass-surface rounded-2xl p-5 sm:p-6">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <div>
            <h2 class="font-display text-base sm:text-lg font-bold text-navy-900">Header Google Sheet (Paste di Sel A1)</h2>
            <p class="text-xs text-slate-500">Salin dan tampal baris header ini ke sel A1 Google Sheet anda.</p>
          </div>
          <button onclick="copyHeaders()" class="min-h-[40px] rounded-2xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 whitespace-nowrap">
            <i class="fa-regular fa-copy mr-1.5"></i>Salin Header
          </button>
        </div>
        <div class="overflow-x-auto rounded-2xl bg-navy-950 p-4 text-slate-100">
          <pre id="headers-preview" class="font-mono text-xs"></pre>
        </div>
      </div>

      <div class="glass-surface rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 class="font-display text-base sm:text-lg font-bold text-navy-900">Tetapan Google Apps Script</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">ID Google Sheet</label>
            <input id="cfg-sheet-id" type="text" value="${defaultSheetId}" class="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-xs" placeholder="Masukkan ID Google Sheet" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">ID Folder Google Drive</label>
            <input id="cfg-drive-id" type="text" value="${defaultDriveId}" class="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-xs" placeholder="Masukkan ID Folder Google Drive" />
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-semibold text-slate-700 mb-1.5">URL Web App Google Apps Script</label>
            <input id="cfg-script-url" type="url" value="${defaultScriptUrl}" class="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-xs" placeholder="https://script.google.com/macros/s/.../exec" />
          </div>
        </div>
        <div class="flex flex-wrap gap-2 justify-end pt-2">
          <button onclick="saveConfig()" class="min-h-[42px] rounded-2xl bg-tealc-700 px-5 py-2 text-xs font-semibold text-white hover:bg-tealc-600">Simpan Tetapan</button>
          <button onclick="syncFromGoogleSheet()" class="min-h-[42px] rounded-2xl bg-navy-900 px-5 py-2 text-xs font-semibold text-white hover:bg-navy-800">Uji & Segerak</button>
        </div>
      </div>
    </section>
  </main>

  <script>
    const LOGO_URL = "${SCHOOL_LOGO_URL}";
    const CLASSES = ['1M','1K','2M','2K','3M','3K','4M','4K','5M','5K','6M','6K'];
    const CRITERIA = [
      { key: 'lantai', label: 'Lantai', max: 30 },
      { key: 'papanPutih', label: 'Papan Putih', max: 10 },
      { key: 'kerusiMeja', label: 'Kerusi / Meja', max: 20 },
      { key: 'tingkap', label: 'Tingkap', max: 10 },
      { key: 'bakulSampah', label: 'Bakul Sampah', max: 10 },
      { key: 'papanKenyataan', label: 'Papan Kenyataan', max: 10 },
      { key: 'hiasanKelas', label: 'Hiasan Kelas', max: 10 }
    ];
    const SHEET_HEADERS = ${headersJson};

    const LS_SCORES = 'chb_scores_v1';
    const LS_META = 'chb_meta_v1';
    const LS_HISTORY = 'chb_history_v1';
    const LS_CONFIG = 'chb_config_v1';
    const LS_RANK = 'chb_rank_unlocked_v1';

    let state = {
      tab: 'borang',
      expanded: '1M',
      activeRecordId: null,
      isFormDirty: false,
      rankUnlocked: localStorage.getItem(LS_RANK) === '1',
      meta: JSON.parse(localStorage.getItem(LS_META) || 'null') || {
        namaProgram: 'Pertandingan Kebersihan Kelas Minggu 1 (2027)',
        minggu: 'Minggu 1',
        guruPenilai: 'CIKGU BONG KOK SIN',
        tarikh: '2027-01-04'
      },
      scores: JSON.parse(localStorage.getItem(LS_SCORES) || 'null') || createEmptyScores(),
      history: JSON.parse(localStorage.getItem(LS_HISTORY) || '[]'),
      config: JSON.parse(localStorage.getItem(LS_CONFIG) || 'null') || {
        appsScriptUrl: "${defaultScriptUrl}",
        sheetId: "${defaultSheetId}",
        driveId: "${defaultDriveId}"
      }
    };

    function createEmptyScores() {
      const m = {};
      CLASSES.forEach(k => { m[k] = { lantai:'', papanPutih:'', kerusiMeja:'', tingkap:'', bakulSampah:'', papanKenyataan:'', hiasanKelas:'' }; });
      return m;
    }

    function createSampleScores() {
      const p = {
        '1M':[27,9,18,9,9,8.5,9],'1K':[25,8.5,16,8,8.5,8,8],'2M':[28,9,17.5,8.5,9,9,8.5],'2K':[24,8,15.5,8,8,7.5,8],
        '3M':[26,8.5,17,9,9,8,8.5],'3K':[27.5,9,18,8.5,8.5,8.5,8],'4M':[29,9.5,19,9,9.5,9,9.5],'4K':[25.5,8.5,16.5,8,8.5,8,8.5],
        '5M':[28,9,18.5,9,9,9,9],'5K':[26.5,8,17,8.5,8.5,8,8],'6M':[28.5,9.5,18.5,9.5,9,8.5,9],'6K':[26,8.5,17.5,8,8.5,8.5,8.5]
      };
      const m = {};
      CLASSES.forEach(k => {
        const a = p[k];
        m[k] = { lantai:String(a[0]), papanPutih:String(a[1]), kerusiMeja:String(a[2]), tingkap:String(a[3]), bakulSampah:String(a[4]), papanKenyataan:String(a[5]), hiasanKelas:String(a[6]) };
      });
      return m;
    }

    function fmt(n) {
      const r = Math.round(n * 10) / 10;
      return Number.isInteger(r) ? String(r) : r.toFixed(1);
    }

    function sanitize(raw, max) {
      if (raw.trim() === '') return '';
      const clean = raw.replace(/[^0-9.]/g, '');
      const n = parseFloat(clean);
      if (isNaN(n)) return '';
      return n > max ? String(max) : clean;
    }

    function computeAll() {
      const rows = CLASSES.map(kelas => {
        const s = state.scores[kelas] || {};
        let hasAny = false, complete = true, total = 0;
        CRITERIA.forEach(c => {
          const v = String(s[c.key] ?? '').trim();
          if (v !== '') { hasAny = true; total += parseFloat(v) || 0; }
          else complete = false;
        });
        return { kelas, scores: s, hasAny, complete, total: Math.round(total * 10) / 10, rank: null };
      });
      const scored = rows.filter(r => r.hasAny).sort((a, b) => b.total - a.total);
      let prev = null, prevRank = 0;
      scored.forEach((r, idx) => {
        if (prev !== null && Math.abs(r.total - prev) < 0.001) r.rank = prevRank;
        else { r.rank = idx + 1; prevRank = idx + 1; prev = r.total; }
      });
      const completedCount = rows.filter(r => r.complete).length;
      const allComplete = completedCount === CLASSES.length;
      const avg = scored.length ? Math.round((scored.reduce((a, b) => a + b.total, 0) / scored.length) * 10) / 10 : 0;
      const max = scored.length ? Math.max(...scored.map(r => r.total)) : 0;
      const topClasses = scored.filter(r => Math.abs(r.total - max) < 0.001).map(r => r.kelas);
      return { rows, completedCount, allComplete, avg, max, topClasses };
    }

    function toast(msg, type = 'ok') {
      const el = document.createElement('div');
      el.className = 'rounded-2xl px-4 py-3 text-xs font-semibold shadow-lg border ' + (type === 'err' ? 'bg-rose-50 text-rose-800 border-rose-200' : 'bg-navy-900 text-white border-navy-800');
      el.textContent = msg;
      document.getElementById('toast-container').appendChild(el);
      setTimeout(() => el.remove(), 3500);
    }

    function switchTab(tab) {
      state.tab = tab;
      ['borang','dashboard','integrasi'].forEach(t => {
        document.getElementById('panel-' + t).classList.toggle('hidden', t !== tab);
      });
      document.querySelectorAll('.tab-btn').forEach(btn => {
        const active = btn.dataset.tab === tab;
        btn.className = 'tab-btn flex-1 md:flex-none rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap ' +
          (active ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-600 hover:text-navy-900');
      });
      if (tab === 'dashboard') renderDashboard();
    }

    function updateScore(kelas, field, value, max) {
      state.isFormDirty = true;
      state.scores[kelas][field] = sanitize(value, max);
      state.rankUnlocked = false;
      localStorage.setItem(LS_RANK, '0');
      localStorage.setItem(LS_SCORES, JSON.stringify(state.scores));
      renderTotalsOnly();
    }

    function handleCellKey(e, rIdx, cIdx) {
      let nr = rIdx, nc = cIdx;
      if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); nr = rIdx + 1; }
      else if (e.key === 'ArrowUp') { e.preventDefault(); nr = rIdx - 1; }
      else if (e.key === 'ArrowRight' && e.target.selectionStart === e.target.value.length) { e.preventDefault(); nc = cIdx + 1; }
      else if (e.key === 'ArrowLeft' && e.target.selectionStart === 0) { e.preventDefault(); nc = cIdx - 1; }
      else return;
      const el = document.getElementById('cell-' + nr + '-' + nc);
      if (el) { el.focus(); el.select(); }
    }

    function renderTotalsOnly() {
      const c = computeAll();
      const showRank = state.rankUnlocked && c.allComplete;
      document.getElementById('kpi-grid').innerHTML = [
        ['Kelas Lengkap', c.completedCount + ' / 12', c.allComplete ? 'Semua lengkap' : (12 - c.completedCount) + ' kelas lagi', 'fa-users text-navy-700'],
        ['Purata Markah', fmt(c.avg) + '%', 'Kiraan automatik', 'fa-circle-check text-tealc-600'],
        ['Markah Tertinggi', fmt(c.max) + '%', showRank && c.topClasses.length ? 'Johan: ' + c.topClasses.join(', ') : 'Selepas Jana PDF', 'fa-trophy text-goldc-600'],
        ['Status Kedudukan', showRank ? 'Rasmi' : (c.allComplete ? 'Sedia PDF' : 'Menunggu'), showRank ? 'Telah dipaparkan' : 'Klik Jana PDF', 'fa-file-pdf text-navy-700']
      ].map(([t,v,s,i]) => \`<div class="glass-stat rounded-2xl p-4 sm:p-5"><div class="flex justify-between text-xs font-medium text-slate-600"><span>\${t}</span><i class="fa-solid \${i}"></i></div><div class="mt-2 font-mono text-2xl font-semibold text-navy-900 tabular-nums">\${v}</div><div class="mt-1 text-xs text-slate-500">\${s}</div></div>\`).join('');

      c.rows.forEach(r => {
        const dt = document.getElementById('tot-' + r.kelas);
        if (dt) {
          dt.textContent = r.hasAny ? fmt(r.total) + '/100' : '—';
          dt.className = 'font-mono text-base font-bold tabular-nums ' + (r.hasAny ? 'text-navy-900' : 'text-slate-300');
        }
        const dr = document.getElementById('rk-' + r.kelas);
        if (dr) {
          if (showRank && r.rank !== null) {
            dr.textContent = r.rank === 1 ? '1 (Johan)' : (r.rank === 2 ? '2 (Naib)' : (r.rank === 3 ? '3 (Ke-3)' : String(r.rank)));
            dr.className = 'font-mono text-sm font-extrabold tabular-nums ' + (r.rank === 1 ? 'text-goldc-700' : (r.rank === 3 ? 'text-tealc-700' : 'text-slate-700'));
          } else {
            dr.textContent = '—';
            dr.className = 'font-mono text-sm text-slate-300';
          }
        }
      });

      const footCells = CRITERIA.map(cr => {
        const vals = c.rows.map(r => parseFloat(r.scores[cr.key])).filter(v => isFinite(v));
        const avgVal = vals.length ? fmt(vals.reduce((a, b) => a + b, 0) / vals.length) : '—';
        return \`<td class="h-12 px-2 border-r border-slate-300 font-mono text-sm font-bold tabular-nums">\${avgVal}</td>\`;
      }).join('');
      const footEl = document.getElementById('full-table-foot');
      if (footEl) {
        footEl.innerHTML = \`<tr class="bg-navy-100/80 border-t-2 border-navy-900/80 font-bold text-navy-900">
          <td class="sticky left-0 z-10 h-12 px-2 border-r-2 border-slate-300 bg-navy-100 text-xs font-extrabold">平均<br/>Purata</td>
          \${footCells}
          <td class="h-12 px-2 border-r border-slate-300 font-mono text-base font-extrabold tabular-nums">\${c.avg > 0 ? fmt(c.avg) + '%' : '—'}</td>
          <td class="h-12 px-2 font-mono text-xs text-slate-600">\${showRank ? 'Rasmi' : 'Belum Dijana'}</td>
        </tr>\`;
      }

      document.getElementById('form-footer-note').innerHTML = c.allComplete
        ? 'Semua <strong>12 kelas</strong> lengkap. Klik <strong>JANA PDF</strong> untuk memuat turun laporan dan memaparkan kedudukan.'
        : 'Lengkapkan <strong>' + (12 - c.completedCount) + ' kelas</strong> lagi sebelum memaparkan kedudukan rasmi.';
    }

    function renderFormTable() {
      const c = computeAll();
      document.getElementById('full-table-body').innerHTML = c.rows.map((r, rIdx) => {
        const bg = rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70';
        return \`<tr class="border-b border-slate-300 hover:bg-navy-50/45 \${bg}">
          <td class="sticky left-0 z-10 h-14 px-3 border-r-2 border-slate-300 font-display text-base font-extrabold text-navy-900 bg-inherit">\${r.kelas}</td>
          \${CRITERIA.map((cr, cIdx) => \`<td class="p-0 border-r border-slate-300 focus-within:bg-blue-50/70">
            <div class="flex h-14 w-full items-center justify-center px-2.5 focus-within:ring-2 focus-within:ring-inset focus-within:ring-navy-700">
              <input id="cell-\${rIdx}-\${cIdx}" type="text" inputmode="decimal" value="\${r.scores[cr.key] || ''}" placeholder="0" onfocus="this.select()" onkeydown="handleCellKey(event,\${rIdx},\${cIdx})" oninput="updateScore('\${r.kelas}','\${cr.key}',this.value,\${cr.max})" class="w-12 bg-transparent text-right font-mono text-base font-bold text-slate-900 placeholder:text-slate-300 tabular-nums focus:outline-none" />
              <span class="ml-0.5 select-none font-mono text-xs font-medium text-slate-400 tabular-nums shrink-0">/\${cr.max}</span>
            </div>
          </td>\`).join('')}
          <td class="h-14 px-3 border-r border-slate-300 bg-navy-50/55"><span id="tot-\${r.kelas}" class="font-mono text-base font-bold tabular-nums">—</span></td>
          <td class="h-14 px-2"><span id="rk-\${r.kelas}" class="font-mono text-sm text-slate-300">—</span></td>
        </tr>\`;
      }).join('');
      renderTotalsOnly();
    }

    function computeRowsForMap(scoresObj) {
      const rows = CLASSES.map(kelas => {
        const s = scoresObj[kelas] || {};
        let hasAny = false, total = 0;
        CRITERIA.forEach(cr => {
          const v = String(s[cr.key] ?? '').trim();
          if (v !== '') { hasAny = true; total += parseFloat(v) || 0; }
        });
        return { kelas, hasAny, total: Math.round(total * 10) / 10, rank: null };
      });
      const scored = rows.filter(r => r.hasAny).sort((a, b) => b.total - a.total);
      let prev = null, prevRank = 0;
      scored.forEach((r, idx) => {
        if (prev !== null && Math.abs(r.total - prev) < 0.001) r.rank = prevRank;
        else { r.rank = idx + 1; prevRank = idx + 1; prev = r.total; }
      });
      return rows;
    }

    function renderDashboard() {
      const currentYear = '2027';
      const yearRecords = state.history.filter(h => {
        const y = (h.meta && h.meta.tarikh && h.meta.tarikh.length >= 4) ? h.meta.tarikh.slice(0, 4) : String(h.savedAt || '').slice(0, 4);
        return y === currentYear;
      });
      const map = {};
      CLASSES.forEach(k => { map[k] = { kelas: k, johan: 0, naib: 0, ketiga: 0, count: 0, sum: 0, max: 0, weeks: [] }; });
      let validSessions = 0;
      yearRecords.forEach(h => {
        const rows = computeRowsForMap(h.scores || {});
        if (!rows.some(r => r.hasAny)) return;
        validSessions++;
        const wk = (h.meta && (h.meta.minggu || h.meta.namaProgram || h.meta.tarikh)) || '-';
        rows.forEach(r => {
          if (!r.hasAny) return;
          const e = map[r.kelas];
          e.count++; e.sum += r.total;
          if (r.total > e.max) e.max = r.total;
          if (r.rank === 1) { e.johan++; e.weeks.push(wk); }
          else if (r.rank === 2) e.naib++;
          else if (r.rank === 3) e.ketiga++;
        });
      });
      const board = Object.values(map).map(e => ({ ...e, avg: e.count ? Math.round((e.sum / e.count) * 10) / 10 : 0 }))
        .sort((a, b) => (b.johan - a.johan) || (b.naib - a.naib) || (b.avg - a.avg) || (b.ketiga - a.ketiga));
      const champs = (validSessions > 0 && board[0].johan > 0)
        ? board.filter(b => b.johan === board[0].johan && b.naib === board[0].naib && Math.abs(b.avg - board[0].avg) < 0.001)
        : [];
      const activeBoard = board.filter(b => b.count > 0).slice(0, 6);

      document.getElementById('yearly-johan-card').innerHTML = validSessions === 0
        ? \`<div class="p-6"><h2 class="font-display text-base sm:text-lg font-bold text-navy-900">Johan Terbaik Tahun \${currentYear}</h2><p class="mt-2 text-xs text-slate-500">Belum ada rekod tersimpan bagi tahun \${currentYear}. Klik <strong>Simpan Data</strong> atau <strong>JANA PDF</strong> untuk mula merekod.</p></div>\`
        : \`<div class="border-b border-slate-200 px-5 sm:px-6 py-4 bg-white/80"><h2 class="font-display text-base sm:text-lg font-bold text-navy-900">Johan Terbaik Tahun \${currentYear}</h2><p class="text-xs text-slate-500">Berdasarkan \${validSessions} sesi penilaian yang disimpan bagi tahun \${currentYear}.</p></div>
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 sm:p-6">
            <div class="lg:col-span-5 rounded-2xl border border-amber-300 bg-amber-50/70 p-6">
              <div class="text-xs font-bold text-goldc-700">Kelas Johan Terbanyak · \${currentYear}</div>
              <div class="mt-3 font-display text-4xl font-extrabold text-navy-900">\${champs.length ? champs.map(x => x.kelas).join(' & ') : '—'}</div>
              <p class="mt-2 text-sm text-slate-700">\${champs.length ? champs[0].johan + 'x Johan daripada ' + validSessions + ' sesi' : 'Tiada data pemenang'}</p>
              \${champs.length ? \`<div class="mt-4 pt-4 border-t border-amber-200 grid grid-cols-2 gap-3 text-xs"><div><span class="text-slate-500 block">Purata Tahunan</span><span class="font-mono text-lg font-bold text-navy-900">\${fmt(champs[0].avg)}%</span></div><div><span class="text-slate-500 block">Markah Tertinggi</span><span class="font-mono text-lg font-bold text-navy-900">\${fmt(champs[0].max)}%</span></div></div>\` : ''}
            </div>
            <div class="lg:col-span-7 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table class="w-full text-left text-xs sm:text-sm"><thead class="bg-navy-900 text-white"><tr><th class="px-3 py-3 text-center">Bil</th><th class="px-3 py-3">Kelas</th><th class="px-3 py-3 text-center">Johan</th><th class="px-3 py-3 text-center">Naib</th><th class="px-3 py-3 text-center">Ke-3</th><th class="px-3 py-3 text-right">Purata</th></tr></thead><tbody class="divide-y divide-slate-200">\${activeBoard.map((item, i) => \`<tr class="\${i===0?'bg-amber-50/50':''}"><td class="px-3 py-2.5 text-center font-mono">\${i+1}</td><td class="px-3 py-2.5 font-display font-bold text-navy-900">\${item.kelas}</td><td class="px-3 py-2.5 text-center font-mono font-bold text-goldc-700">\${item.johan}</td><td class="px-3 py-2.5 text-center font-mono">\${item.naib}</td><td class="px-3 py-2.5 text-center font-mono text-tealc-700">\${item.ketiga}</td><td class="px-3 py-2.5 text-right font-mono font-semibold text-navy-900">\${fmt(item.avg)}%</td></tr>\`).join('')}</tbody></table>
            </div>
          </div>\`;

      const c = computeAll();
      const showRank = state.rankUnlocked && c.allComplete;
      const top1 = c.rows.filter(r => r.rank === 1 && r.hasAny).map(r => r.kelas).join(', ') || '—';
      const top2 = c.rows.filter(r => r.rank === 2 && r.hasAny).map(r => r.kelas).join(', ') || '—';
      const top3 = c.rows.filter(r => r.rank === 3 && r.hasAny).map(r => r.kelas).join(', ') || '—';
      document.getElementById('podium-grid').innerHTML = [
        ['Tempat Pertama', showRank ? top1 : '—', 'bg-amber-50 border-amber-300 text-goldc-700'],
        ['Tempat Kedua', showRank ? top2 : '—', 'bg-slate-100 border-slate-300 text-slate-700'],
        ['Tempat Ketiga', showRank ? top3 : '—', 'bg-teal-50 border-teal-300 text-tealc-700']
      ].map(([l,v,cls]) => \`<div class="rounded-2xl border p-5 \${cls}"><div class="text-xs font-semibold">\${l}</div><div class="mt-2 font-display text-2xl font-bold text-navy-900">\${v}</div></div>\`).join('');

      document.getElementById('chart-bars').innerHTML = c.rows.map(r => \`
        <div class="grid grid-cols-[44px_1fr_56px] items-center gap-3">
          <span class="font-display text-xs font-bold text-navy-900">\${r.kelas}</span>
          <div class="h-3.5 overflow-hidden rounded-full bg-slate-100"><div class="h-full rounded-full \${r.total>=85?'bg-tealc-600':'bg-navy-700'}" style="width:\${r.hasAny ? Math.min(100,r.total) : 0}%"></div></div>
          <span class="text-right font-mono text-xs font-semibold tabular-nums">\${r.hasAny ? fmt(r.total)+'%' : '—'}</span>
        </div>\`).join('');

      document.getElementById('history-container').innerHTML = state.history.length === 0
        ? '<p class="p-8 text-center text-sm text-slate-500">Belum ada rekod disimpan.</p>'
        : \`<table class="w-full text-left text-sm"><thead class="bg-slate-50 text-xs text-slate-600"><tr><th class="px-5 py-3">Program</th><th class="px-4 py-3">Minggu</th><th class="px-4 py-3">Tarikh</th><th class="px-4 py-3 text-right">Purata</th></tr></thead><tbody class="divide-y divide-slate-200">\${state.history.map(h => \`<tr><td class="px-5 py-3 font-semibold text-navy-900">\${h.meta.namaProgram}</td><td class="px-4 py-3">\${h.meta.minggu}</td><td class="px-4 py-3">\${h.meta.tarikh}</td><td class="px-4 py-3 text-right font-mono font-semibold">\${fmt(h.averageTotal)}%</td></tr>\`).join('')}</tbody></table>\`;
    }

    function readMetaInputs() {
      state.meta = {
        namaProgram: document.getElementById('meta-program').value.trim() || 'Pertandingan Kebersihan Kelas',
        minggu: document.getElementById('meta-minggu').value.trim(),
        guruPenilai: document.getElementById('meta-guru').value.trim(),
        tarikh: document.getElementById('meta-tarikh').value
      };
      localStorage.setItem(LS_META, JSON.stringify(state.meta));
    }

    function fillSample() {
      state.isFormDirty = true;
      state.activeRecordId = null;
      state.scores = createSampleScores();
      state.rankUnlocked = false;
      localStorage.setItem(LS_RANK, '0');
      localStorage.setItem(LS_SCORES, JSON.stringify(state.scores));
      renderFormTable();
      toast('Data contoh 12 kelas telah diisi.');
    }

    function clearAllScores() {
      state.isFormDirty = true;
      state.activeRecordId = null;
      state.scores = createEmptyScores();
      state.rankUnlocked = false;
      localStorage.setItem(LS_RANK, '0');
      localStorage.setItem(LS_SCORES, JSON.stringify(state.scores));
      renderFormTable();
      toast('Semua markah telah dikosongkan.');
    }

    async function parseAppsScriptJson(res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = (await res.text()).trim();
      if (!text) throw new Error('Respons kosong daripada Apps Script.');
      try {
        const data = JSON.parse(text);
        if (data && data.ok === false) {
          throw new Error(data.error || data.message || 'Ralat tidak diketahui.');
        }
        return data;
      } catch (err) {
        if (text.startsWith('<') || text.toLowerCase().includes('<html')) {
          const m = text.match(/Service Spreadsheets[^<"]+|Service Drive[^<"]+|Exception:\\s*[^<"]+/i);
          throw new Error(m ? m[0].trim() : 'Halaman ralat HTML (semak SHEET_ID & Deploy versi baharu).');
        }
        throw err;
      }
    }

    function getSessionKey(meta) {
      return String(meta.tarikh || '').trim() + '||' + String(meta.minggu || '').trim().toLowerCase() + '||' + String(meta.namaProgram || '').trim().toLowerCase();
    }

    function getRecordTs(rec) {
      const parsed = Date.parse(rec.savedAt || '');
      const m = String(rec.id || '').match(/^KB-(\\d{10,})$/);
      const idTs = m ? Number(m[1]) : 0;
      if (String(rec.savedAt || '').length <= 10 && idTs > 0) return idTs;
      return Math.max(isNaN(parsed) ? 0 : parsed, idTs);
    }

    async function handleSaveData(pdfGenerated = false) {
      readMetaInputs();
      const c = computeAll();
      const key = getSessionKey(state.meta);
      const existing = state.history.find(h => h.id === state.activeRecordId || getSessionKey(h.meta || {}) === key);
      const rec = {
        id: existing ? existing.id : ('KB-' + Date.now()),
        savedAt: new Date().toISOString(),
        meta: { ...state.meta },
        scores: JSON.parse(JSON.stringify(state.scores)),
        pdfGenerated,
        averageTotal: c.avg,
        source: 'local',
        pendingSync: true
      };

      if (state.config.appsScriptUrl) {
        const rows = c.rows.map(r => [
          rec.id, rec.savedAt, rec.meta.namaProgram, rec.meta.minggu, rec.meta.tarikh, rec.meta.guruPenilai,
          r.kelas, r.scores.lantai, r.scores.papanPutih, r.scores.kerusiMeja, r.scores.tingkap, r.scores.bakulSampah,
          r.scores.papanKenyataan, r.scores.hiasanKelas, r.hasAny ? fmt(r.total) : '',
          pdfGenerated && r.rank ? String(r.rank) : '', pdfGenerated ? 'Dijana' : 'Draf'
        ]);
        try {
          const res = await fetch(state.config.appsScriptUrl, {
            method: 'POST',
            cache: 'no-store',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'saveScores', recordId: rec.id, meta: rec.meta, rows })
          });
          const data = await parseAppsScriptJson(res);
          rec.source = 'sheet';
          rec.pendingSync = false;
          state.activeRecordId = rec.id;
          state.isFormDirty = false;
          state.history = [rec, ...state.history.filter(h => h.id !== rec.id)].slice(0, 100);
          localStorage.setItem(LS_HISTORY, JSON.stringify(state.history));
          toast(data.message || 'Data berjaya disimpan dan dihantar ke Google Sheet.');
          syncFromGoogleSheet(true, false);
          return;
        } catch (e) {
          state.history = [rec, ...state.history.filter(h => h.id !== rec.id)].slice(0, 100);
          localStorage.setItem(LS_HISTORY, JSON.stringify(state.history));
          toast('Gagal menyimpan ke Google Sheet: ' + (e && e.message ? e.message : 'Ralat sambungan.'), 'err');
          return;
        }
      }
      state.history = [rec, ...state.history.filter(h => h.id !== rec.id)].slice(0, 100);
      state.isFormDirty = false;
      localStorage.setItem(LS_HISTORY, JSON.stringify(state.history));
      toast('Data disimpan secara tempatan. Sambungkan Google Apps Script untuk auto-sync.');
    }

    async function loadLogoImage(url) {
      return new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.referrerPolicy = 'no-referrer';
        const timer = setTimeout(() => resolve(null), 3000);
        img.onload = () => { clearTimeout(timer); resolve(img); };
        img.onerror = () => { clearTimeout(timer); resolve(null); };
        img.src = url;
      });
    }

    async function renderLetterheadPng() {
      const cv = document.createElement('canvas');
      cv.width = 1600; cv.height = 230;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 1600, 230);
      ctx.fillStyle = '#102542'; ctx.fillRect(0, 0, 1600, 10);
      const logo = await loadLogoImage(LOGO_URL);
      if (logo) {
        try {
          const ratio = Math.min(152 / logo.naturalWidth, 152 / logo.naturalHeight);
          const w = logo.naturalWidth * ratio, h = logo.naturalHeight * ratio;
          ctx.drawImage(logo, 36 + (152 - w)/2, 38 + (152 - h)/2, w, h);
        } catch (e) {}
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#102542'; ctx.font = '700 44px "Noto Sans SC", sans-serif';
      ctx.fillText('石隆门中华公学', 830, 58);
      ctx.fillStyle = '#0f766e'; ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('SJKC CHUNG HUA BAU · BAU, SARAWAK', 830, 100);
      ctx.fillStyle = '#1e293b'; ctx.font = '600 32px "Noto Sans SC", sans-serif';
      ctx.fillText('课室整洁比赛评分表格', 830, 144);
      ctx.fillStyle = '#0f172a'; ctx.font = '700 25px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('BORANG PEMARKAHAN PERTANDINGAN KEBERSIHAN KELAS', 830, 185);
      ctx.fillStyle = '#102542'; ctx.fillRect(0, 220, 1600, 4);
      ctx.fillStyle = '#0d9488'; ctx.fillRect(0, 226, 1600, 2);
      return cv.toDataURL('image/png');
    }

    async function handleGeneratePDF() {
      readMetaInputs();
      const doc = new jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pw = doc.internal.pageSize.getWidth();
      const ph = doc.internal.pageSize.getHeight();
      const mx = 12, cw = pw - mx * 2;
      doc.setDrawColor(203, 213, 225); doc.setLineWidth(0.35);
      doc.rect(8, 8, pw - 16, ph - 16);

      const headerPng = await renderLetterheadPng();
      doc.addImage(headerPng, 'PNG', mx, 12, cw, 27);

      doc.setFillColor(242, 246, 251); doc.setDrawColor(203, 213, 225);
      doc.roundedRect(mx, 44, cw, 18, 2, 2, 'FD');
      doc.setFont('helvetica', 'bold'); doc.setFontSize(8); doc.setTextColor(71, 85, 105);
      doc.text('NAMA PROGRAM / AKTIVITI', mx + 4, 49.5);
      doc.text('MINGGU', mx + 114, 49.5);
      doc.text('TARIKH', mx + 148, 49.5);
      doc.setFontSize(9.5); doc.setTextColor(16, 37, 66);
      doc.text((state.meta.namaProgram || '-').slice(0, 56), mx + 4, 55.8);
      doc.text(state.meta.minggu || '-', mx + 114, 55.8);
      doc.text(state.meta.tarikh || '-', mx + 148, 55.8);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(100, 116, 139);
      doc.text('Guru Penilai: ' + (state.meta.guruPenilai || '-'), mx + 4, 60);

      const c = computeAll();
      doc.autoTable({
        startY: 67,
        margin: { left: mx, right: mx },
        head: [['Kelas','Lantai\\n(30%)','Papan\\nPutih (10%)','Kerusi/\\nMeja (20%)','Tingkap\\n(10%)','Bakul\\nSampah (10%)','Papan\\nKenyataan (10%)','Hiasan\\nKelas (10%)','Jumlah\\n(100%)','Kedudukan']],
        body: c.rows.map(r => [r.kelas, r.scores.lantai||'-', r.scores.papanPutih||'-', r.scores.kerusiMeja||'-', r.scores.tingkap||'-', r.scores.bakulSampah||'-', r.scores.papanKenyataan||'-', r.scores.hiasanKelas||'-', r.hasAny ? fmt(r.total) : '-', r.rank ? '#' + r.rank : '-']),
        theme: 'grid',
        styles: { fontSize: 8.6, halign: 'center', valign: 'middle', cellPadding: 3.6, lineColor: [148,163,184], lineWidth: 0.2 },
        headStyles: { fillColor: [16,37,66], textColor: 255, fontSize: 7.4, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248,250,252] }
      });

      const fy = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? doc.lastAutoTable.finalY : 195;
      const sy = Math.min(fy + 20, 245);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(51, 65, 85);
      doc.text('Disediakan & Dinilai oleh:', mx + 2, sy);
      doc.text('Disahkan oleh:', pw / 2 + 6, sy);
      doc.line(mx + 2, sy + 14, mx + 76, sy + 14);
      doc.line(pw / 2 + 6, sy + 14, pw / 2 + 80, sy + 14);
      doc.setFont('helvetica', 'bold'); doc.setTextColor(15, 23, 42);
      doc.text('Nama Guru Penilai: ' + (state.meta.guruPenilai || '____________'), mx + 2, sy + 19);
      doc.text('Guru Besar / PK HEM', pw / 2 + 6, sy + 19);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(71, 85, 105);
      doc.text('Tarikh: ' + (state.meta.tarikh || '____________'), mx + 2, sy + 24.5);
      doc.text('SJKC Chung Hua Bau, Sarawak', pw / 2 + 6, sy + 24.5);

      const safeName = (state.meta.namaProgram || 'Borang_Kebersihan_Kelas').replace(/[\\\\/:*?"<>|]+/g, '').replace(/\\s+/g, '_').slice(0, 80);
      const filename = safeName + '.pdf';
      const base64 = (doc.output('datauristring') || '').split(',')[1] || '';

      if (c.allComplete) {
        state.rankUnlocked = true;
        localStorage.setItem(LS_RANK, '1');
      }
      renderFormTable();

      if (state.config.appsScriptUrl && base64) {
        try {
          const res = await fetch(state.config.appsScriptUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify({ action: 'uploadPdf', filename, mimeType: 'application/pdf', base64, meta: state.meta })
          });
          const data = await parseAppsScriptJson(res);
          toast(data.message || ('Laporan PDF "' + filename + '" berjaya dihantar ke Google Drive.'));
        } catch (e) {
          toast('Gagal menghantar PDF ke Google Drive: ' + (e && e.message ? e.message : 'Ralat sambungan.'), 'err');
        }
      } else {
        toast('URL Web App Apps Script belum ditetapkan.', 'err');
      }
    }

    function copyHeaders() {
      const tsv = SHEET_HEADERS.join('\\t');
      navigator.clipboard.writeText(tsv).then(() => toast('Header Google Sheet disalin (paste di sel A1).'));
    }

    function saveConfig() {
      state.config = {
        sheetId: document.getElementById('cfg-sheet-id').value.trim(),
        driveId: document.getElementById('cfg-drive-id').value.trim(),
        appsScriptUrl: document.getElementById('cfg-script-url').value.trim()
      };
      localStorage.setItem(LS_CONFIG, JSON.stringify(state.config));
      toast('Tetapan Google Sheet & Drive disimpan.');
    }

    async function syncFromGoogleSheet(silent, forceLoadForm) {
      if (!silent) saveConfig();
      const url = (state.config && state.config.appsScriptUrl) || '';
      if (!url) { if (!silent) toast('Masukkan URL Web App Apps Script dahulu.', 'err'); return; }
      try {
        const sep = url.includes('?') ? '&' : '?';
        const res = await fetch(url + sep + 'action=getAll&_t=' + Date.now(), { cache: 'no-store' });
        const json = await parseAppsScriptJson(res);
        const rawRows = Array.isArray(json.rows) ? json.rows : [];
        const grouped = {};
        rawRows.forEach(r => {
          const id = String(r.Rekod_ID || '').trim();
          if (!id) return;
          if (!grouped[id]) {
            grouped[id] = {
              id,
              savedAt: String(r.Tarikh_Simpan || new Date().toISOString()),
              meta: {
                namaProgram: String(r.Nama_Program || 'Pertandingan Kebersihan Kelas'),
                minggu: String(r.Minggu || '-'),
                tarikh: String(r.Tarikh_Penilaian || '').slice(0, 10),
                guruPenilai: String(r.Guru_Penilai || '')
              },
              scores: createEmptyScores(),
              pdfGenerated: String(r.Status_PDF || '').trim() === 'Dijana',
              averageTotal: 0,
              source: 'sheet',
              pendingSync: false
            };
          }
          if (String(r.Status_PDF || '').trim() === 'Dijana') grouped[id].pdfGenerated = true;
          const k = String(r.Kelas || '').trim().toUpperCase();
          if (CLASSES.includes(k)) {
            const norm = v => { if (v == null || String(v).trim() === '') return ''; const n = Number(v); return isFinite(n) ? fmt(n) : String(v).trim(); };
            grouped[id].scores[k] = {
              lantai: norm(r.Lantai_30),
              papanPutih: norm(r.Papan_Putih_10),
              kerusiMeja: norm(r.Kerusi_Meja_20),
              tingkap: norm(r.Tingkap_10),
              bakulSampah: norm(r.Bakul_Sampah_10),
              papanKenyataan: norm(r.Papan_Kenyataan_10),
              hiasanKelas: norm(r.Hiasan_Kelas_10)
            };
          }
        });
        const syncedRecords = Object.values(grouped).map(rec => {
          const rows = computeRowsForMap(rec.scores).filter(x => x.hasAny);
          rec.averageTotal = rows.length ? Math.round((rows.reduce((a, b) => a + b.total, 0) / rows.length) * 10) / 10 : 0;
          return rec;
        }).sort((a, b) => getRecordTs(b) - getRecordTs(a));

        const seenIds = new Set(syncedRecords.map(x => x.id));
        const seenKeys = new Set(syncedRecords.map(x => getSessionKey(x.meta || {})));
        const unsynced = state.history.filter(x => x.pendingSync === true && !seenIds.has(x.id) && !seenKeys.has(getSessionKey(x.meta || {})));
        state.history = [...syncedRecords, ...unsynced];
        localStorage.setItem(LS_HISTORY, JSON.stringify(state.history.slice(0, 100)));

        if (syncedRecords.length > 0 && (forceLoadForm || !state.isFormDirty)) {
          const target = (state.activeRecordId && syncedRecords.find(r => r.id === state.activeRecordId)) || syncedRecords[0];
          state.meta = { ...target.meta };
          state.scores = JSON.parse(JSON.stringify(target.scores));
          state.rankUnlocked = target.pdfGenerated;
          state.activeRecordId = target.id;
          state.isFormDirty = false;
          document.getElementById('meta-program').value = state.meta.namaProgram || '';
          document.getElementById('meta-minggu').value = state.meta.minggu || '';
          document.getElementById('meta-tarikh').value = state.meta.tarikh || '2027-01-04';
          document.getElementById('meta-guru').value = state.meta.guruPenilai || '';
          renderFormTable();
        }
        if (state.tab === 'dashboard') renderDashboard();
        if (!silent) toast('Berjaya segerak ' + syncedRecords.length + ' rekod dari Google Sheet.');
      } catch (e) {
        if (!silent) toast('Gagal segerak dari Google Sheet: ' + (e && e.message ? e.message : 'Ralat sambungan.'), 'err');
      }
    }

    // Boot
    document.querySelectorAll('.tab-btn').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
    if (state.meta.guruPenilai === 'Cikgu Lim Mei Ling') state.meta.guruPenilai = 'CIKGU BONG KOK SIN';
    if (!state.config.sheetId || String(state.config.sheetId).startsWith('1HFNwc2ce9oZnEWnnODQFOKLmLZ4uSGPX')) {
      state.config.sheetId = "${defaultSheetId}";
      localStorage.setItem(LS_CONFIG, JSON.stringify(state.config));
      const cfgSheetEl = document.getElementById('cfg-sheet-id');
      if (cfgSheetEl) cfgSheetEl.value = state.config.sheetId;
    }
    document.getElementById('meta-program').value = state.meta.namaProgram || '';
    document.getElementById('meta-minggu').value = state.meta.minggu || '';
    document.getElementById('meta-tarikh').value = state.meta.tarikh || '2027-01-04';
    document.getElementById('meta-guru').value = state.meta.guruPenilai || '';
    ['meta-program','meta-minggu','meta-tarikh','meta-guru'].forEach(id => {
      const el = document.getElementById(id);
      el.addEventListener('input', () => { state.isFormDirty = true; readMetaInputs(); });
      el.addEventListener('change', () => { state.isFormDirty = true; readMetaInputs(); });
    });
    document.getElementById('headers-preview').textContent = SHEET_HEADERS.join('\\t');
    renderFormTable();
    switchTab('borang');
    syncFromGoogleSheet(true, true);
    window.addEventListener('focus', () => syncFromGoogleSheet(true, false));
    window.addEventListener('online', () => syncFromGoogleSheet(true, false));
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncFromGoogleSheet(true, false); });
    setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) syncFromGoogleSheet(true, false); }, 30000);
  </script>
</body>
</html>`;
}

export function downloadStandaloneHtml(config?: {
  appsScriptUrl?: string;
  sheetId?: string;
  driveId?: string;
}) {
  const html = buildStandaloneHtmlDocument(config);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'borang-pemarkahan-kebersihan-kelas.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

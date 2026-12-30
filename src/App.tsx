import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClipboardList,
  Download,
  FileDown,
  LayoutDashboard,
  Sheet,
  X,
} from 'lucide-react';
import {
  APP_YEAR,
  DEFAULT_APPS_SCRIPT_URL,
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_SHEET_ID,
  EVALUATOR_LIST,
  FORM_TITLE_MS,
  FORM_TITLE_ZH,
  SCHOOL_NAME_MS,
  SCHOOL_NAME_ZH,
  type ActiveTab,
  type ClassName,
  type ClassScoresMap,
  type FormMeta,
  type SavedSubmissionRecord,
  type ScoreValues,
} from './types';
import {
  computeClassRows,
  createDefaultMeta,
  createEmptyScoresMap,
  createSampleScoresMap,
  sanitizeScoreInput,
} from './utils/scoring';
import { generateCleanlinessPDF } from './utils/pdfGenerator';
import {
  deleteSubmissionFromGoogleSheet,
  fetchHistoryFromGoogleSheet,
  getRecordSessionKey,
  saveSubmissionToGoogleSheet,
  STORAGE_KEYS,
  uploadPdfToGoogleDrive,
} from './utils/googleSheet';
import { downloadStandaloneHtml } from './utils/standaloneHtml';
import { SchoolLogo } from './components/SchoolLogo';
import { ScoringFormView } from './components/ScoringFormView';
import { DashboardView } from './components/DashboardView';
import { IntegrationView } from './components/IntegrationView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info' | 'error';
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('borang');
  const [meta, setMeta] = useState<FormMeta>(() => {
    const stored = readJson<FormMeta>(STORAGE_KEYS.META, createDefaultMeta());
    if (
      !stored.guruPenilai ||
      stored.guruPenilai === 'Cikgu Lim Mei Ling' ||
      !EVALUATOR_LIST.includes(stored.guruPenilai as (typeof EVALUATOR_LIST)[number])
    ) {
      return {
        ...stored,
        guruPenilai: EVALUATOR_LIST[0],
        tarikh: stored.tarikh?.startsWith(APP_YEAR) ? stored.tarikh : `${APP_YEAR}-01-04`,
      };
    }
    return stored;
  });
  const [scoresMap, setScoresMap] = useState<ClassScoresMap>(() =>
    readJson<ClassScoresMap>(STORAGE_KEYS.SCORES, createEmptyScoresMap())
  );
  const [history, setHistory] = useState<SavedSubmissionRecord[]>(() =>
    readJson<SavedSubmissionRecord[]>(STORAGE_KEYS.HISTORY, [])
  );
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const isFormDirtyRef = useRef<boolean>(false);
  const activeRecordIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeRecordIdRef.current = activeRecordId;
  }, [activeRecordId]);

  const [rankUnlocked, setRankUnlocked] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.RANK_UNLOCKED) === '1'
  );
  const [appsScriptUrl, setAppsScriptUrl] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.APPS_SCRIPT_URL) || DEFAULT_APPS_SCRIPT_URL
  );
  const [sheetId, setSheetId] = useState<string>(() => {
    const stored = (localStorage.getItem(STORAGE_KEYS.SHEET_ID) || '').trim();
    if (!stored || stored.startsWith('1HFNwc2ce9oZnEWnnODQFOKLmLZ4uSGPX')) {
      return DEFAULT_SHEET_ID;
    }
    return stored;
  });
  const [driveId, setDriveId] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.DRIVE_ID) || DEFAULT_DRIVE_FOLDER_ID
  );

  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  function pushToast(text: string, tone: ToastMessage['tone'] = 'info') {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.META, JSON.stringify(meta));
  }, [meta]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SCORES, JSON.stringify(scoresMap));
  }, [scoresMap]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RANK_UNLOCKED, rankUnlocked ? '1' : '0');
  }, [rankUnlocked]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.APPS_SCRIPT_URL, appsScriptUrl);
    localStorage.setItem(STORAGE_KEYS.SHEET_ID, sheetId);
    localStorage.setItem(STORAGE_KEYS.DRIVE_ID, driveId);
  }, [appsScriptUrl, sheetId, driveId]);

  const syncAuthoritativeFromSheet = useCallback(
    async (options?: { forceLoadForm?: boolean; silent?: boolean }) => {
      const url = appsScriptUrl.trim();
      if (!url) return false;
      const res = await fetchHistoryFromGoogleSheet(url);
      if (!res.ok) {
        if (!options?.silent) {
          pushToast(res.message, 'error');
        }
        return false;
      }

      // Single Source of Truth: gantikan rekod lama dengan data sebenar Google Sheet.
      // Hanya simpan draf luar talian (pendingSync === true) yang belum berjaya dihantar.
      setHistory((prev) => {
        const seenIds = new Set(res.records.map((r) => r.id));
        const seenKeys = new Set(res.records.map((r) => getRecordSessionKey(r.meta)));
        const unsyncedDrafts = prev.filter(
          (r) =>
            r.pendingSync === true &&
            !seenIds.has(r.id) &&
            !seenKeys.has(getRecordSessionKey(r.meta))
        );
        return [...res.records, ...unsyncedDrafts];
      });

      // Kemas kini borang aktif supaya semua peranti memaparkan data terkini yang sama
      // selagi guru tidak sedang menaip perubahan yang belum disimpan.
      if (res.records.length > 0 && (options?.forceLoadForm || !isFormDirtyRef.current)) {
        const currentId = activeRecordIdRef.current;
        const matched = currentId ? res.records.find((r) => r.id === currentId) : undefined;
        const target = matched || res.records[0];
        setMeta({ ...target.meta });
        setScoresMap(JSON.parse(JSON.stringify(target.scores)) as ClassScoresMap);
        setRankUnlocked(target.pdfGenerated);
        setActiveRecordId(target.id);
        isFormDirtyRef.current = false;
      } else if (res.records.length === 0 && options?.forceLoadForm) {
        setScoresMap(createEmptyScoresMap());
        setRankUnlocked(false);
        setActiveRecordId(null);
        isFormDirtyRef.current = false;
      }

      if (!options?.silent) {
        pushToast(res.message, 'success');
      }
      return true;
    },
    [appsScriptUrl]
  );

  // Auto-sync live data from Google Sheet on mount and when switching tabs
  useEffect(() => {
    if (!appsScriptUrl.trim()) return;
    void syncAuthoritativeFromSheet({ silent: true });
  }, [appsScriptUrl, activeTab, syncAuthoritativeFromSheet]);

  // Auto-sync when returning to app on phone, reconnecting online, or every 30s
  useEffect(() => {
    if (!appsScriptUrl.trim()) return;

    const handleResume = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void syncAuthoritativeFromSheet({ silent: true });
      }
    };
    const handleOnline = () => {
      void syncAuthoritativeFromSheet({ silent: true });
    };

    window.addEventListener('focus', handleResume);
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleResume);
    const intervalId = window.setInterval(handleResume, 30000);

    return () => {
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleResume);
      window.clearInterval(intervalId);
    };
  }, [appsScriptUrl, syncAuthoritativeFromSheet]);

  const MAX_BY_FIELD: Record<keyof ScoreValues, number> = {
    lantai: 30,
    papanPutih: 10,
    kerusiMeja: 20,
    tingkap: 10,
    bakulSampah: 10,
    papanKenyataan: 10,
    hiasanKelas: 10,
  };

  function handleMetaChange(nextMeta: FormMeta) {
    isFormDirtyRef.current = true;
    setMeta(nextMeta);
  }

  function handleScoreChange(kelas: ClassName, field: keyof ScoreValues, value: string) {
    isFormDirtyRef.current = true;
    const sanitized = sanitizeScoreInput(value, MAX_BY_FIELD[field]);
    setScoresMap((prev) => ({
      ...prev,
      [kelas]: {
        ...prev[kelas],
        [field]: sanitized,
      },
    }));
    // Reset unlocked ranking whenever marks are edited until PDF is regenerated
    if (rankUnlocked) {
      setRankUnlocked(false);
    }
  }

  function handleFillSample() {
    isFormDirtyRef.current = true;
    setActiveRecordId(null);
    setScoresMap(createSampleScoresMap());
    setRankUnlocked(false);
    pushToast('Data contoh untuk 12 kelas (1M – 6K) telah dimuatkan.', 'info');
  }

  function handleClearAll() {
    isFormDirtyRef.current = true;
    setActiveRecordId(null);
    setScoresMap(createEmptyScoresMap());
    setRankUnlocked(false);
    pushToast('Semua markah telah dikosongkan.', 'info');
  }

  function buildRecordFromCurrent(pdfGenerated: boolean): SavedSubmissionRecord {
    const computed = computeClassRows(scoresMap);
    const sessionKey = getRecordSessionKey(meta);
    const matchingExisting = history.find(
      (r) => r.id === activeRecordId || getRecordSessionKey(r.meta) === sessionKey
    );
    const id = matchingExisting?.id || `KB-${Date.now()}`;
    return {
      id,
      savedAt: new Date().toISOString(),
      meta: { ...meta },
      scores: JSON.parse(JSON.stringify(scoresMap)) as ClassScoresMap,
      pdfGenerated,
      averageTotal: computed.averageTotal,
      topClass: computed.topClasses.join(', ') || '-',
      topScore: computed.highestTotal,
      source: 'local',
      pendingSync: true,
    };
  }

  async function handleSaveData() {
    setIsSaving(true);
    try {
      const record = buildRecordFromCurrent(rankUnlocked);

      if (appsScriptUrl.trim()) {
        const res = await saveSubmissionToGoogleSheet(appsScriptUrl, record);
        if (res.ok) {
          const syncedRecord: SavedSubmissionRecord = {
            ...record,
            source: 'sheet',
            pendingSync: false,
          };
          setActiveRecordId(record.id);
          isFormDirtyRef.current = false;
          setHistory((prev) => {
            const withoutSame = prev.filter((r) => r.id !== syncedRecord.id);
            return [syncedRecord, ...withoutSame];
          });
          pushToast(res.message, 'success');
          // Tarik semula rekod sahih daripada Google Sheet supaya semua peranti tepat & setara
          void syncAuthoritativeFromSheet({ silent: true });
        } else {
          setHistory((prev) => {
            const withoutSame = prev.filter((r) => r.id !== record.id);
            return [record, ...withoutSame].slice(0, 50);
          });
          pushToast(res.message, 'error');
        }
      } else {
        setHistory((prev) => {
          const withoutSame = prev.filter((r) => r.id !== record.id);
          return [record, ...withoutSame].slice(0, 50);
        });
        isFormDirtyRef.current = false;
        pushToast(
          'Data disimpan secara tempatan. Sambungkan URL Apps Script di tab Google Sheet untuk auto-sync.',
          'success'
        );
      }
    } finally {
      setIsSaving(false);
    }
  }

  async function handleGeneratePdf() {
    setIsGeneratingPdf(true);
    try {
      const computed = computeClassRows(scoresMap);
      const pdfResult = await generateCleanlinessPDF(meta, scoresMap);

      const shouldUnlockRank = computed.allComplete;
      if (shouldUnlockRank) {
        setRankUnlocked(true);
      }

      if (appsScriptUrl.trim()) {
        const driveRes = await uploadPdfToGoogleDrive(
          appsScriptUrl,
          pdfResult.filename,
          pdfResult.base64,
          meta
        );
        pushToast(
          driveRes.ok
            ? `Laporan PDF "${pdfResult.filename}" berjaya dihantar ke Google Drive.`
            : driveRes.message,
          driveRes.ok ? 'success' : 'error'
        );
      } else {
        pushToast(
          'URL Web App Google Apps Script belum ditetapkan di tab Google Sheet.',
          'error'
        );
      }
    } catch {
      pushToast('Ralat semasa menjana laporan PDF. Sila cuba semula.', 'error');
    } finally {
      setIsGeneratingPdf(false);
    }
  }

  async function handleSyncFromSheet() {
    if (!appsScriptUrl.trim()) {
      pushToast('Masukkan URL Web App Google Apps Script di tab Google Sheet dahulu.', 'info');
      return;
    }
    setIsSyncing(true);
    try {
      await syncAuthoritativeFromSheet({ forceLoadForm: true, silent: false });
    } finally {
      setIsSyncing(false);
    }
  }

  function handleLoadRecord(rec: SavedSubmissionRecord) {
    setMeta({ ...rec.meta });
    setScoresMap(JSON.parse(JSON.stringify(rec.scores)) as ClassScoresMap);
    setRankUnlocked(rec.pdfGenerated);
    setActiveRecordId(rec.id);
    isFormDirtyRef.current = false;
    setActiveTab('borang');
    pushToast(`Rekod "${rec.meta.namaProgram}" dimuat semula ke borang.`, 'info');
  }

  async function handleRegeneratePdf(rec: SavedSubmissionRecord) {
    try {
      const result = await generateCleanlinessPDF(rec.meta, rec.scores, false);
      if (appsScriptUrl.trim()) {
        const driveRes = await uploadPdfToGoogleDrive(
          appsScriptUrl,
          result.filename,
          result.base64,
          rec.meta
        );
        pushToast(
          driveRes.ok
            ? `Laporan PDF "${result.filename}" berjaya dihantar ke Google Drive.`
            : driveRes.message,
          driveRes.ok ? 'success' : 'error'
        );
      } else {
        pushToast('URL Web App Google Apps Script belum ditetapkan.', 'error');
      }
    } catch {
      pushToast('Gagal menghantar semula laporan PDF.', 'error');
    }
  }

  async function handleDeleteRecord(id: string) {
    const target = history.find((r) => r.id === id);
    if (target?.source === 'sheet' && appsScriptUrl.trim()) {
      const res = await deleteSubmissionFromGoogleSheet(appsScriptUrl, id);
      if (res.ok) {
        if (activeRecordId === id) {
          setActiveRecordId(null);
          isFormDirtyRef.current = false;
        }
        await syncAuthoritativeFromSheet({ forceLoadForm: true, silent: true });
        pushToast(res.message, 'success');
      } else {
        pushToast(res.message, 'error');
      }
      return;
    }

    setHistory((prev) => prev.filter((r) => r.id !== id));
    if (activeRecordId === id) {
      setActiveRecordId(null);
    }
    pushToast('Rekod draf tempatan telah dipadam.', 'info');
  }

  function handleDownloadStandaloneHtml() {
    downloadStandaloneHtml({ appsScriptUrl, sheetId, driveId });
    pushToast('Fail HTML tunggal borang-pemarkahan-kebersihan-kelas.html dimuat turun.', 'success');
  }

  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof ClipboardList }> = [
    { id: 'borang', label: 'Borang', icon: ClipboardList },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'integrasi', label: 'Google Sheet', icon: Sheet },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8 h-16">
          {/* Zone 1: School Logo & Single-line Brand Title */}
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <SchoolLogo className="h-10 w-10 sm:h-11 sm:w-11" />
            <span className="font-display text-sm sm:text-base font-bold tracking-tight text-navy-900 whitespace-nowrap truncate">
              {SCHOOL_NAME_ZH}
            </span>
          </div>

          {/* Zone 2: Primary Navigation Links */}
          <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-navy-900' : 'text-slate-500 hover:text-navy-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-navy-900" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={handleGeneratePdf}
            disabled={isGeneratingPdf}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-2xl bg-navy-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition hover:bg-navy-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            <span>{isGeneratingPdf ? 'Menjana...' : 'JANA PDF'}</span>
          </button>
        </div>

        {/* Compact Mobile Navigation Row */}
        <nav
          className="flex md:hidden items-center justify-around border-t border-slate-200/70 bg-white/95 px-2"
          aria-label="Navigasi mudah alih"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition whitespace-nowrap ${
                  active
                    ? 'border-navy-900 text-navy-900'
                    : 'border-transparent text-slate-500'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Institutional Hero Header */}
        <div className="mb-6 sm:mb-7 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="hidden sm:block pt-0.5">
              <SchoolLogo className="h-14 w-14" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-teal-700">
                {SCHOOL_NAME_MS} · Tahun {APP_YEAR} · {FORM_TITLE_ZH}
              </p>
              <h1 className="mt-1 font-display text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-navy-900 text-balance">
                {FORM_TITLE_MS}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleDownloadStandaloneHtml}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-slate-200 bg-white/90 px-4 py-2 text-xs sm:text-sm font-semibold text-navy-900 shadow-xs transition hover:bg-white hover:border-navy-700/30 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4 text-teal-600" aria-hidden="true" />
              Muat Turun HTML Tunggal
            </button>
          </div>
        </div>

        {/* Active Tab View */}
        {activeTab === 'borang' && (
          <ScoringFormView
            meta={meta}
            onMetaChange={handleMetaChange}
            scoresMap={scoresMap}
            onScoreChange={handleScoreChange}
            rankUnlocked={rankUnlocked}
            onSaveData={handleSaveData}
            onGeneratePdf={handleGeneratePdf}
            onFillSample={handleFillSample}
            onClearAll={handleClearAll}
            isSaving={isSaving}
            isGeneratingPdf={isGeneratingPdf}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            currentScores={scoresMap}
            rankUnlocked={rankUnlocked}
            history={history}
            appsScriptUrl={appsScriptUrl}
            isSyncing={isSyncing}
            onSyncFromSheet={handleSyncFromSheet}
            onLoadRecord={handleLoadRecord}
            onRegeneratePdf={handleRegeneratePdf}
            onDeleteRecord={handleDeleteRecord}
            onSwitchToForm={() => setActiveTab('borang')}
          />
        )}

        {activeTab === 'integrasi' && (
          <IntegrationView
            appsScriptUrl={appsScriptUrl}
            sheetId={sheetId}
            driveId={driveId}
            isSyncing={isSyncing}
            onUpdateConfig={({ appsScriptUrl: url, sheetId: sid, driveId: did }) => {
              setAppsScriptUrl(url);
              setSheetId(sid);
              setDriveId(did);
            }}
            onTestAndSync={handleSyncFromSheet}
            onDownloadStandaloneHtml={handleDownloadStandaloneHtml}
          />
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200/80 bg-white/70">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500">
          <span>{SCHOOL_NAME_ZH} ({SCHOOL_NAME_MS}) · Bau, Sarawak · Tahun {APP_YEAR}</span>
          <span>Laporan PDF rasmi satu muka surat menggunakan jsPDF &amp; jspdf-autotable</span>
        </div>
      </footer>

      {/* Non-blocking Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-medium shadow-lg transition ${
              toast.tone === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-900'
                : toast.tone === 'success'
                  ? 'border-navy-800 bg-navy-900 text-white'
                  : 'border-slate-200 bg-white text-slate-800'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              aria-label="Tutup notifikasi"
              className="opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <OfflineIndicator />
    </div>
  );
}

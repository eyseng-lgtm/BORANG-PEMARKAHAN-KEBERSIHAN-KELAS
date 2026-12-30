import { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { GOOGLE_SHEET_HEADERS } from '../types';
import { getSheetHeaderTSV } from '../utils/googleSheet';
import { buildAppsScriptCode } from '../utils/appsScriptCode';

interface IntegrationViewProps {
  appsScriptUrl: string;
  sheetId: string;
  driveId: string;
  isSyncing: boolean;
  onUpdateConfig: (next: {
    appsScriptUrl: string;
    sheetId: string;
    driveId: string;
  }) => void;
  onTestAndSync: () => Promise<void>;
  onDownloadStandaloneHtml: () => void;
}

export function IntegrationView({
  appsScriptUrl,
  sheetId,
  driveId,
  isSyncing,
  onUpdateConfig,
  onTestAndSync,
  onDownloadStandaloneHtml,
}: IntegrationViewProps) {
  const [copiedTsv, setCopiedTsv] = useState(false);
  const [copiedCsv, setCopiedCsv] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  const headerTsv = getSheetHeaderTSV();
  const headerCsv = GOOGLE_SHEET_HEADERS.join(', ');
  const appsScriptCode = useMemo(
    () => buildAppsScriptCode(sheetId, driveId),
    [sheetId, driveId]
  );

  async function copyText(text: string, mode: 'tsv' | 'csv' | 'script') {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    if (mode === 'tsv') {
      setCopiedTsv(true);
      window.setTimeout(() => setCopiedTsv(false), 2000);
    } else if (mode === 'csv') {
      setCopiedCsv(true);
      window.setTimeout(() => setCopiedCsv(false), 2000);
    } else {
      setCopiedScript(true);
      window.setTimeout(() => setCopiedScript(false), 2200);
    }
  }

  return (
    <div className="space-y-6">
      {/* Standalone Single-File HTML Export */}
      <section className="glass-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-base sm:text-lg font-bold text-navy-900">
              Muat Turun Versi Satu Fail HTML Tunggal
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
              Dapatkan fail <span className="font-mono text-navy-900">borang-pemarkahan-kebersihan-kelas.html</span> lengkap dengan ID Google Sheet &amp; Google Drive anda, Tailwind CSS CDN, FontAwesome, jsPDF, jspdf-autotable, dan Vanilla JavaScript.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadStandaloneHtml}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-600 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Muat Turun Fail HTML
          </button>
        </div>
      </section>

      {/* Google Apps Script Connection Form */}
      <section className="glass-surface rounded-2xl p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-base sm:text-lg font-bold text-navy-900">
            Langkah 1: ID Google Sheet, ID Drive &amp; URL Web App Apps Script
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            ID Google Sheet dan ID Folder Google Drive anda telah dimasukkan secara automatik. Selepas deploy Apps Script di bawah, tampalkan URL Web App (<span className="font-mono">/exec</span>) ke ruang ketiga.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sheetId" className="block text-xs font-semibold text-slate-700 mb-1.5">
              ID Google Sheet
            </label>
            <input
              id="sheetId"
              type="text"
              value={sheetId}
              onChange={(e) =>
                onUpdateConfig({ appsScriptUrl, sheetId: e.target.value, driveId })
              }
              placeholder="Contoh: 1xx5-f9ttztAM2WSYaDUr9gg7jUqz1munXyRRfS2wFoA"
              className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
            />
          </div>

          <div>
            <label htmlFor="driveId" className="block text-xs font-semibold text-slate-700 mb-1.5">
              ID Folder Google Drive (Simpanan PDF)
            </label>
            <input
              id="driveId"
              type="text"
              value={driveId}
              onChange={(e) =>
                onUpdateConfig({ appsScriptUrl, sheetId, driveId: e.target.value })
              }
              placeholder="Contoh: 12WZyCII181owMGW2o1mJpzAH-eRrCPDg"
              className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="appsScriptUrl" className="block text-xs font-semibold text-slate-700 mb-1.5">
              URL Web App Google Apps Script
            </label>
            <input
              id="appsScriptUrl"
              type="url"
              value={appsScriptUrl}
              onChange={(e) =>
                onUpdateConfig({ appsScriptUrl: e.target.value, sheetId, driveId })
              }
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-white px-4 py-2.5 font-mono text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200/80">
          <div className="text-xs text-slate-500">
            Status sambungan:{' '}
            <span className="font-semibold text-navy-900">
              {appsScriptUrl.trim() ? 'URL telah disimpan (Sedia segerak)' : 'Menunggu URL Web App (/exec)'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {sheetId.trim() && (
              <a
                href={`https://docs.google.com/spreadsheets/d/${sheetId.trim().split('?')[0]}/edit`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Buka Sheet
              </a>
            )}
            {driveId.trim() && (
              <a
                href={`https://drive.google.com/drive/folders/${driveId.trim().split('?')[0]}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Buka Drive
              </a>
            )}
            <button
              type="button"
              onClick={onTestAndSync}
              disabled={isSyncing || !appsScriptUrl.trim()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl bg-navy-900 px-5 py-2 text-xs sm:text-sm font-semibold text-white transition hover:bg-navy-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
              {isSyncing ? 'Menguji...' : 'Uji & Segerak Data'}
            </button>
          </div>
        </div>
      </section>

      {/* Google Apps Script Code Box */}
      <section className="glass-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-navy-900">
              Langkah 2: Kod Penuh Google Apps Script (Code.gs)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Salin kod di bawah ke Google Sheet → <strong>Extensions → Apps Script</strong>, jalankan <span className="font-mono font-semibold text-navy-900">setup()</span> sekali, kemudian klik <strong>Deploy → New deployment → Web app</strong> (Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong>).
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyText(appsScriptCode, 'script')}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-navy-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedScript ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copiedScript ? 'Kod Disalin!' : 'Salin Kod Code.gs'}
          </button>
        </div>

        <div className="max-h-[420px] overflow-auto rounded-2xl bg-navy-950 p-4 text-slate-100">
          <pre className="font-mono text-xs leading-relaxed whitespace-pre">
            {appsScriptCode}
          </pre>
        </div>
      </section>

      {/* Google Sheet Column Headers */}
      <section className="glass-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-navy-900">
              Rujukan Header Google Sheet (Sel A1)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Fungsi <span className="font-mono font-semibold text-navy-900">setup()</span> akan mengisi 17 lajur ini secara automatik, atau anda boleh salin dan tampal manual ke sel <span className="font-mono font-semibold text-navy-900">A1</span>.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => copyText(headerTsv, 'tsv')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy-900 transition hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedTsv ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedTsv ? 'Disalin!' : 'Salin TSV'}
            </button>
            <button
              type="button"
              onClick={() => copyText(headerCsv, 'csv')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCsv ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Code2 className="h-3.5 w-3.5" />}
              {copiedCsv ? 'Disalin' : 'CSV'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl bg-navy-950 p-4 text-slate-100">
          <pre className="font-mono text-xs leading-relaxed whitespace-pre">
            {headerTsv}
          </pre>
        </div>
      </section>
    </div>
  );
}

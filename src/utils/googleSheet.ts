import {
  CLASS_LIST,
  GOOGLE_SHEET_HEADERS,
  type ClassScoresMap,
  type FormMeta,
  type SavedSubmissionRecord,
} from '../types';
import { computeClassRows, createEmptyScoresMap, formatScore } from './scoring';

export const STORAGE_KEYS = {
  META: 'kebersihan_kelas_meta_v1',
  SCORES: 'kebersihan_kelas_scores_v1',
  HISTORY: 'kebersihan_kelas_history_v1',
  RANK_UNLOCKED: 'kebersihan_kelas_rank_unlocked_v1',
  APPS_SCRIPT_URL: 'kebersihan_kelas_apps_script_url_v1',
  SHEET_ID: 'kebersihan_kelas_sheet_id_v1',
  DRIVE_ID: 'kebersihan_kelas_drive_id_v1',
} as const;

export function getSheetHeaderTSV(): string {
  return GOOGLE_SHEET_HEADERS.join('\t');
}

export function buildSheetRowsPayload(
  recordId: string,
  meta: FormMeta,
  scoresMap: ClassScoresMap,
  pdfGenerated: boolean
) {
  const savedAt = new Date().toISOString();
  const computed = computeClassRows(scoresMap);

  return computed.rows.map((row) => [
    recordId,
    savedAt,
    meta.namaProgram,
    meta.minggu,
    meta.tarikh,
    meta.guruPenilai,
    row.kelas,
    row.scores.lantai,
    row.scores.papanPutih,
    row.scores.kerusiMeja,
    row.scores.tingkap,
    row.scores.bakulSampah,
    row.scores.papanKenyataan,
    row.scores.hiasanKelas,
    row.hasAnyScore ? formatScore(row.total) : '',
    pdfGenerated && row.rank !== null ? String(row.rank) : '',
    pdfGenerated ? 'Dijana' : 'Draf',
  ]);
}

interface AppsScriptJson {
  ok?: boolean;
  error?: string;
  message?: string;
  url?: string;
  rows?: Array<Record<string, unknown>>;
}

function extractHtmlError(raw: string): string | null {
  const spreadsheetErr = raw.match(/Service Spreadsheets[^<"]+/i);
  if (spreadsheetErr) return spreadsheetErr[0].trim();
  const driveErr = raw.match(/Service Drive[^<"]+|No item with the given ID[^<"]+/i);
  if (driveErr) return driveErr[0].trim();
  const genericErr = raw.match(/Exception:\s*[^<"]+/i);
  if (genericErr) return genericErr[0].trim();
  return null;
}

async function parseAppsScriptResponse(res: Response): Promise<AppsScriptJson> {
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Respons kosong daripada Google Apps Script.');
  }
  try {
    const parsed = JSON.parse(trimmed) as AppsScriptJson;
    if (parsed && parsed.ok === false) {
      throw new Error(parsed.error || parsed.message || 'Ralat tidak diketahui daripada Google Apps Script.');
    }
    return parsed;
  } catch (err) {
    if (trimmed.startsWith('<') || trimmed.toLowerCase().includes('<html')) {
      const detail = extractHtmlError(trimmed);
      throw new Error(
        detail ||
          'Google Apps Script memulangkan halaman ralat HTML (semak SHEET_ID, kebenaran akses, dan Deploy versi baharu).'
      );
    }
    throw err instanceof Error ? err : new Error('Format respons Google Apps Script tidak sah.');
  }
}

export async function saveSubmissionToGoogleSheet(
  appsScriptUrl: string,
  record: SavedSubmissionRecord
): Promise<{ ok: boolean; message: string }> {
  const url = appsScriptUrl.trim();
  if (!url) {
    return {
      ok: false,
      message: 'URL Web App Google Apps Script belum ditetapkan.',
    };
  }

  const rows = buildSheetRowsPayload(record.id, record.meta, record.scores, record.pdfGenerated);

  try {
    const res = await fetch(url, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'saveScores',
        recordId: record.id,
        meta: record.meta,
        rows,
      }),
    });
    const data = await parseAppsScriptResponse(res);
    return {
      ok: true,
      message: data.message || 'Data berjaya dihantar dan disegerakkan ke Google Sheet.',
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Gagal menyimpan ke Google Sheet: ${err.message}`
          : 'Gagal menyimpan ke Google Sheet. Data disimpan secara tempatan.',
    };
  }
}

export async function deleteSubmissionFromGoogleSheet(
  appsScriptUrl: string,
  recordId: string
): Promise<{ ok: boolean; message: string }> {
  const url = appsScriptUrl.trim();
  if (!url) {
    return {
      ok: false,
      message: 'URL Web App Google Apps Script belum ditetapkan.',
    };
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'deleteRecord',
        recordId,
      }),
    });
    const data = await parseAppsScriptResponse(res);
    return {
      ok: true,
      message: data.message || 'Rekod berjaya dipadam daripada Google Sheet.',
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Gagal memadam dari Google Sheet: ${err.message}`
          : 'Gagal memadam rekod daripada Google Sheet.',
    };
  }
}

export function getRecordSessionKey(meta: FormMeta): string {
  const prog = (meta.namaProgram || '').trim().toLowerCase();
  const week = (meta.minggu || '').trim().toLowerCase();
  const date = (meta.tarikh || '').trim();
  return `${date}||${week}||${prog}`;
}

function extractRecordTimestamp(rec: SavedSubmissionRecord): number {
  const parsed = Date.parse(rec.savedAt);
  const idMatch = rec.id.match(/^KB-(\d{10,})$/);
  const idTs = idMatch ? Number(idMatch[1]) : 0;
  // If savedAt is date-only (length <= 10), prefer exact millisecond timestamp from KB-<ts>
  if (rec.savedAt.length <= 10 && idTs > 0) return idTs;
  if (!Number.isNaN(parsed) && parsed > 0) return Math.max(parsed, idTs);
  return idTs;
}

function normalizeSheetCell(val: unknown): string {
  if (val === undefined || val === null) return '';
  const str = String(val).trim();
  if (str === '') return '';
  const num = Number(str);
  if (Number.isFinite(num)) {
    return formatScore(num);
  }
  return str;
}

export async function uploadPdfToGoogleDrive(
  appsScriptUrl: string,
  filename: string,
  base64: string,
  meta: FormMeta
): Promise<{ ok: boolean; message: string; fileUrl?: string }> {
  const url = appsScriptUrl.trim();
  if (!url) {
    return {
      ok: false,
      message: 'URL Web App Google Apps Script belum ditetapkan untuk menghantar laporan ke Google Drive.',
    };
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'uploadPdf',
        filename,
        mimeType: 'application/pdf',
        base64,
        meta,
      }),
    });
    const data = await parseAppsScriptResponse(res);
    return {
      ok: true,
      message: data.message || 'Laporan PDF berjaya dihantar ke Google Drive.',
      fileUrl: data.url,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Gagal menghantar PDF ke Google Drive: ${err.message}`
          : 'Gagal menghantar laporan PDF ke Google Drive.',
    };
  }
}

export async function fetchHistoryFromGoogleSheet(
  appsScriptUrl: string
): Promise<{ ok: boolean; records: SavedSubmissionRecord[]; message: string }> {
  const url = appsScriptUrl.trim();
  if (!url) {
    return {
      ok: false,
      records: [],
      message: 'Sila masukkan URL Web App Google Apps Script terlebih dahulu.',
    };
  }

  try {
    const separator = url.includes('?') ? '&' : '?';
    const res = await fetch(`${url}${separator}action=getAll&_t=${Date.now()}`, {
      cache: 'no-store',
    });
    const json = await parseAppsScriptResponse(res);
    const rawRows = Array.isArray(json?.rows) ? json.rows : [];

    // Group flat sheet rows back into SavedSubmissionRecord by Rekod_ID
    const grouped = new Map<string, SavedSubmissionRecord>();

    for (const r of rawRows) {
      const id = String(r.Rekod_ID ?? '').trim();
      if (!id) continue;

      if (!grouped.has(id)) {
        grouped.set(id, {
          id,
          savedAt: String(r.Tarikh_Simpan ?? new Date().toISOString()),
          meta: {
            namaProgram: String(r.Nama_Program ?? 'Pertandingan Kebersihan Kelas'),
            minggu: String(r.Minggu ?? '-'),
            tarikh: String(r.Tarikh_Penilaian ?? '').slice(0, 10),
            guruPenilai: String(r.Guru_Penilai ?? ''),
          },
          scores: createEmptyScoresMap(),
          pdfGenerated: String(r.Status_PDF ?? '').trim() === 'Dijana',
          averageTotal: 0,
          topClass: '-',
          topScore: 0,
          source: 'sheet',
          pendingSync: false,
        });
      }

      const rec = grouped.get(id)!;
      if (String(r.Status_PDF ?? '').trim() === 'Dijana') {
        rec.pdfGenerated = true;
      }
      const kelas = String(r.Kelas ?? '').trim().toUpperCase() as (typeof CLASS_LIST)[number];
      if (CLASS_LIST.includes(kelas)) {
        rec.scores[kelas] = {
          lantai: normalizeSheetCell(r.Lantai_30),
          papanPutih: normalizeSheetCell(r.Papan_Putih_10),
          kerusiMeja: normalizeSheetCell(r.Kerusi_Meja_20),
          tingkap: normalizeSheetCell(r.Tingkap_10),
          bakulSampah: normalizeSheetCell(r.Bakul_Sampah_10),
          papanKenyataan: normalizeSheetCell(r.Papan_Kenyataan_10),
          hiasanKelas: normalizeSheetCell(r.Hiasan_Kelas_10),
        };
      }
    }

    const records = Array.from(grouped.values()).map((rec) => {
      const computed = computeClassRows(rec.scores);
      return {
        ...rec,
        averageTotal: computed.averageTotal,
        topClass: computed.topClasses.join(', ') || '-',
        topScore: computed.highestTotal,
      };
    });

    records.sort((a, b) => extractRecordTimestamp(b) - extractRecordTimestamp(a));

    return {
      ok: true,
      records,
      message: `${records.length} rekod berjaya disegerakkan dari Google Sheet.`,
    };
  } catch (err) {
    return {
      ok: false,
      records: [],
      message:
        err instanceof Error
          ? `Gagal mengambil data dari Google Sheet (${err.message}).`
          : 'Gagal mengambil data dari Google Sheet.',
    };
  }
}

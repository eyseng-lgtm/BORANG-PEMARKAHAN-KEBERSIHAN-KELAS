export const SCHOOL_LOGO_URL =
  'https://i.postimg.cc/x8kSSswX/7bau25-removebg-preview-(1).png';

export const SCHOOL_NAME_ZH = '石隆门中华公学';
export const SCHOOL_NAME_MS = 'SJKC CHUNG HUA BAU';
export const FORM_TITLE_ZH = '课室整洁比赛评分表格';
export const FORM_TITLE_MS = 'BORANG PEMARKAHAN PERTANDINGAN KEBERSIHAN KELAS';
export const APP_YEAR = '2027';
export const DEFAULT_SHEET_ID = '1xx5-f9ttztAM2WSYaDUr9gg7jUqz1munXyRRfS2wFoA';
export const DEFAULT_DRIVE_FOLDER_ID = '12WZyCII181owMGW2o1mJpzAH-eRrCPDg';
export const DEFAULT_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbx54qGZStEOnDOGctWNGtHsh1nt57QOKce-UfOXMB4r8jJXpOiCga4Ag2B4aMfcMQBh/exec';

export const EVALUATOR_LIST = [
  'CIKGU BONG KOK SIN',
  'CIKGU ALVYIAN SONIA ANAK JUDO',
  'CIKGU LIEW JOON LING',
  'CIKGU GOH LEE LING',
  'CIKGU CHUA SIAW TING',
  'CIKGU LEE TECK CHOO',
  'CIKGU LIEW SHEAU TYUG',
  'USTAZAH NURFARAH IZZATI BINTI ZAINUDIN',
] as const;

export const CLASS_LIST = [
  '1M', '1K',
  '2M', '2K',
  '3M', '3K',
  '4M', '4K',
  '5M', '5K',
  '6M', '6K',
] as const;

export type ClassName = (typeof CLASS_LIST)[number];

export interface CriterionConfig {
  key: keyof ScoreValues;
  labelMs: string;
  labelShortMs: string;
  labelZh: string;
  max: number;
  sheetHeader: string;
}

export interface ScoreValues {
  lantai: string;
  papanPutih: string;
  kerusiMeja: string;
  tingkap: string;
  bakulSampah: string;
  papanKenyataan: string;
  hiasanKelas: string;
}

export const CRITERIA: readonly CriterionConfig[] = [
  {
    key: 'lantai',
    labelMs: 'Lantai',
    labelShortMs: 'Lantai',
    labelZh: '地板',
    max: 30,
    sheetHeader: 'Lantai_30',
  },
  {
    key: 'papanPutih',
    labelMs: 'Papan Putih',
    labelShortMs: 'P. Putih',
    labelZh: '白板',
    max: 10,
    sheetHeader: 'Papan_Putih_10',
  },
  {
    key: 'kerusiMeja',
    labelMs: 'Kerusi / Meja',
    labelShortMs: 'Kerusi/Meja',
    labelZh: '桌椅',
    max: 20,
    sheetHeader: 'Kerusi_Meja_20',
  },
  {
    key: 'tingkap',
    labelMs: 'Tingkap',
    labelShortMs: 'Tingkap',
    labelZh: '窗',
    max: 10,
    sheetHeader: 'Tingkap_10',
  },
  {
    key: 'bakulSampah',
    labelMs: 'Bakul Sampah',
    labelShortMs: 'B. Sampah',
    labelZh: '垃圾桶',
    max: 10,
    sheetHeader: 'Bakul_Sampah_10',
  },
  {
    key: 'papanKenyataan',
    labelMs: 'Papan Kenyataan',
    labelShortMs: 'P. Kenyataan',
    labelZh: '布告栏',
    max: 10,
    sheetHeader: 'Papan_Kenyataan_10',
  },
  {
    key: 'hiasanKelas',
    labelMs: 'Hiasan Kelas',
    labelShortMs: 'Hiasan',
    labelZh: '课室布置',
    max: 10,
    sheetHeader: 'Hiasan_Kelas_10',
  },
] as const;

export const GOOGLE_SHEET_HEADERS = [
  'Rekod_ID',
  'Tarikh_Simpan',
  'Nama_Program',
  'Minggu',
  'Tarikh_Penilaian',
  'Guru_Penilai',
  'Kelas',
  'Lantai_30',
  'Papan_Putih_10',
  'Kerusi_Meja_20',
  'Tingkap_10',
  'Bakul_Sampah_10',
  'Papan_Kenyataan_10',
  'Hiasan_Kelas_10',
  'Markah_Keseluruhan',
  'Kedudukan',
  'Status_PDF',
] as const;

export interface FormMeta {
  namaProgram: string;
  minggu: string;
  guruPenilai: string;
  tarikh: string;
}

export type ClassScoresMap = Record<ClassName, ScoreValues>;

export interface ClassComputedRow {
  kelas: ClassName;
  scores: ScoreValues;
  hasAnyScore: boolean;
  isComplete: boolean;
  total: number;
  rank: number | null;
}

export interface SavedSubmissionRecord {
  id: string;
  savedAt: string;
  meta: FormMeta;
  scores: ClassScoresMap;
  pdfGenerated: boolean;
  averageTotal: number;
  topClass: string;
  topScore: number;
  source: 'local' | 'sheet';
  pendingSync?: boolean;
}

export type ActiveTab = 'borang' | 'dashboard' | 'integrasi';

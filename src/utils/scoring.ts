import {
  APP_YEAR,
  CLASS_LIST,
  CRITERIA,
  EVALUATOR_LIST,
  type ClassComputedRow,
  type ClassName,
  type ClassScoresMap,
  type FormMeta,
  type ScoreValues,
} from '../types';

export function createEmptyScores(): ScoreValues {
  return {
    lantai: '',
    papanPutih: '',
    kerusiMeja: '',
    tingkap: '',
    bakulSampah: '',
    papanKenyataan: '',
    hiasanKelas: '',
  };
}

export function createEmptyScoresMap(): ClassScoresMap {
  const map = {} as ClassScoresMap;
  for (const kelas of CLASS_LIST) {
    map[kelas] = createEmptyScores();
  }
  return map;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export function createDefaultMeta(): FormMeta {
  return {
    namaProgram: `Pertandingan Kebersihan Kelas Minggu 1 (${APP_YEAR})`,
    minggu: 'Minggu 1',
    guruPenilai: EVALUATOR_LIST[0],
    tarikh: `${APP_YEAR}-01-04`,
  };
}

export function createSampleScoresMap(): ClassScoresMap {
  const preset: Record<ClassName, [number, number, number, number, number, number, number]> = {
    '1M': [27, 9, 18, 9, 9, 8.5, 9],
    '1K': [25, 8.5, 16, 8, 8.5, 8, 8],
    '2M': [28, 9, 17.5, 8.5, 9, 9, 8.5],
    '2K': [24, 8, 15.5, 8, 8, 7.5, 8],
    '3M': [26, 8.5, 17, 9, 9, 8, 8.5],
    '3K': [27.5, 9, 18, 8.5, 8.5, 8.5, 8],
    '4M': [29, 9.5, 19, 9, 9.5, 9, 9.5],
    '4K': [25.5, 8.5, 16.5, 8, 8.5, 8, 8.5],
    '5M': [28, 9, 18.5, 9, 9, 9, 9],
    '5K': [26.5, 8, 17, 8.5, 8.5, 8, 8],
    '6M': [28.5, 9.5, 18.5, 9.5, 9, 8.5, 9],
    '6K': [26, 8.5, 17.5, 8, 8.5, 8.5, 8.5],
  };

  const map = {} as ClassScoresMap;
  for (const kelas of CLASS_LIST) {
    const [lantai, papanPutih, kerusiMeja, tingkap, bakulSampah, papanKenyataan, hiasanKelas] =
      preset[kelas];
    map[kelas] = {
      lantai: String(lantai),
      papanPutih: String(papanPutih),
      kerusiMeja: String(kerusiMeja),
      tingkap: String(tingkap),
      bakulSampah: String(bakulSampah),
      papanKenyataan: String(papanKenyataan),
      hiasanKelas: String(hiasanKelas),
    };
  }
  return map;
}

export function sanitizeScoreInput(raw: string, max: number): string {
  if (raw.trim() === '') return '';
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (cleaned === '') return '';
  const parts = cleaned.split('.');
  const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
  const num = parseFloat(normalized);
  if (Number.isNaN(num)) return '';
  if (num > max) return String(max);
  if (num < 0) return '0';
  return normalized;
}

export function parseScore(val: string): number {
  const n = parseFloat(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function formatScore(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function computeClassRows(scoresMap: ClassScoresMap): {
  rows: ClassComputedRow[];
  completedCount: number;
  allComplete: boolean;
  averageTotal: number;
  highestTotal: number;
  topClasses: ClassName[];
} {
  const rows: ClassComputedRow[] = CLASS_LIST.map((kelas) => {
    const scores = scoresMap[kelas] ?? createEmptyScores();
    let hasAnyScore = false;
    let isComplete = true;
    let total = 0;

    for (const c of CRITERIA) {
      const raw = (scores[c.key] ?? '').trim();
      if (raw !== '') {
        hasAnyScore = true;
        total += parseScore(raw);
      } else {
        isComplete = false;
      }
    }

    return {
      kelas,
      scores,
      hasAnyScore,
      isComplete,
      total: Math.round(total * 10) / 10,
      rank: null,
    };
  });

  const completedRows = rows.filter((r) => r.isComplete);
  const completedCount = completedRows.length;
  const allComplete = completedCount === CLASS_LIST.length;

  // Competition ranking (1, 2, 2, 4) across completed rows
  const sortedForRank = [...rows]
    .filter((r) => r.hasAnyScore)
    .sort((a, b) => b.total - a.total);

  let lastScore: number | null = null;
  let lastRank = 0;
  const rankMap = new Map<ClassName, number>();

  sortedForRank.forEach((row, index) => {
    if (lastScore !== null && Math.abs(row.total - lastScore) < 0.001) {
      rankMap.set(row.kelas, lastRank);
    } else {
      const currentRank = index + 1;
      rankMap.set(row.kelas, currentRank);
      lastRank = currentRank;
      lastScore = row.total;
    }
  });

  for (const row of rows) {
    row.rank = row.hasAnyScore ? (rankMap.get(row.kelas) ?? null) : null;
  }

  const scoredRows = rows.filter((r) => r.hasAnyScore);
  const averageTotal =
    scoredRows.length > 0
      ? Math.round((scoredRows.reduce((acc, r) => acc + r.total, 0) / scoredRows.length) * 10) / 10
      : 0;

  const highestTotal =
    scoredRows.length > 0 ? Math.max(...scoredRows.map((r) => r.total)) : 0;

  const topClasses =
    scoredRows.length > 0
      ? scoredRows.filter((r) => Math.abs(r.total - highestTotal) < 0.001).map((r) => r.kelas)
      : [];

  return {
    rows,
    completedCount,
    allComplete,
    averageTotal,
    highestTotal,
    topClasses,
  };
}

export function sanitizeFilename(name: string): string {
  const base = name.trim() || 'Borang_Pemarkahan_Kebersihan_Kelas';
  return base
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 80);
}

export function formatMalayDate(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  const months = [
    'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
    'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember',
  ];
  const mIdx = parseInt(month, 10) - 1;
  if (mIdx < 0 || mIdx > 11) return isoDate;
  return `${parseInt(day, 10)} ${months[mIdx]} ${year}`;
}

export function getCriteriaAverages(scoresMap: ClassScoresMap) {
  return CRITERIA.map((criterion) => {
    let sum = 0;
    let count = 0;
    for (const kelas of CLASS_LIST) {
      const val = scoresMap[kelas]?.[criterion.key]?.trim() ?? '';
      if (val !== '') {
        sum += parseScore(val);
        count += 1;
      }
    }
    const avg = count > 0 ? Math.round((sum / count) * 10) / 10 : 0;
    const pct = criterion.max > 0 ? Math.round((avg / criterion.max) * 100) : 0;
    return {
      key: criterion.key,
      label: criterion.labelMs,
      max: criterion.max,
      avg,
      pct,
    };
  });
}

export interface YearlyClassStat {
  kelas: ClassName;
  johanCount: number;
  naibCount: number;
  ketigaCount: number;
  sessionsCount: number;
  averageScore: number;
  highestScore: number;
  johanWeeks: string[];
}

export interface YearlyJohanSummary {
  year: string;
  availableYears: string[];
  totalSessions: number;
  championClasses: YearlyClassStat[];
  leaderboard: YearlyClassStat[];
}

export function computeYearlyJohanStats(
  history: Array<{
    meta: FormMeta;
    scores: ClassScoresMap;
    savedAt: string;
  }>,
  targetYear?: string
): YearlyJohanSummary {
  const currentSystemYear = APP_YEAR;
  const yearsSet = new Set<string>([currentSystemYear]);

  for (const rec of history) {
    const recYear =
      rec.meta.tarikh && rec.meta.tarikh.length >= 4
        ? rec.meta.tarikh.slice(0, 4)
        : rec.savedAt.slice(0, 4);
    if (/^\d{4}$/.test(recYear)) {
      yearsSet.add(recYear);
    }
  }

  const availableYears = Array.from(yearsSet).sort((a, b) => b.localeCompare(a));
  const year = targetYear && yearsSet.has(targetYear) ? targetYear : currentSystemYear;

  const yearRecords = history.filter((rec) => {
    const recYear =
      rec.meta.tarikh && rec.meta.tarikh.length >= 4
        ? rec.meta.tarikh.slice(0, 4)
        : rec.savedAt.slice(0, 4);
    return recYear === year;
  });

  const statMap = new Map<
    ClassName,
    {
      kelas: ClassName;
      johanCount: number;
      naibCount: number;
      ketigaCount: number;
      sessionsCount: number;
      totalSum: number;
      highestScore: number;
      johanWeeks: string[];
    }
  >();

  for (const kelas of CLASS_LIST) {
    statMap.set(kelas, {
      kelas,
      johanCount: 0,
      naibCount: 0,
      ketigaCount: 0,
      sessionsCount: 0,
      totalSum: 0,
      highestScore: 0,
      johanWeeks: [],
    });
  }

  let validSessions = 0;

  for (const rec of yearRecords) {
    const computed = computeClassRows(rec.scores);
    const hasScored = computed.rows.some((r) => r.hasAnyScore);
    if (!hasScored) continue;

    validSessions += 1;
    const weekLabel = rec.meta.minggu?.trim() || rec.meta.namaProgram || rec.meta.tarikh;

    for (const row of computed.rows) {
      if (!row.hasAnyScore) continue;
      const entry = statMap.get(row.kelas)!;
      entry.sessionsCount += 1;
      entry.totalSum += row.total;
      if (row.total > entry.highestScore) {
        entry.highestScore = row.total;
      }
      if (row.rank === 1) {
        entry.johanCount += 1;
        entry.johanWeeks.push(weekLabel);
      } else if (row.rank === 2) {
        entry.naibCount += 1;
      } else if (row.rank === 3) {
        entry.ketigaCount += 1;
      }
    }
  }

  const leaderboard: YearlyClassStat[] = Array.from(statMap.values())
    .map((entry) => ({
      kelas: entry.kelas,
      johanCount: entry.johanCount,
      naibCount: entry.naibCount,
      ketigaCount: entry.ketigaCount,
      sessionsCount: entry.sessionsCount,
      averageScore:
        entry.sessionsCount > 0
          ? Math.round((entry.totalSum / entry.sessionsCount) * 10) / 10
          : 0,
      highestScore: Math.round(entry.highestScore * 10) / 10,
      johanWeeks: entry.johanWeeks,
    }))
    .sort((a, b) => {
      if (b.johanCount !== a.johanCount) return b.johanCount - a.johanCount;
      if (b.naibCount !== a.naibCount) return b.naibCount - a.naibCount;
      if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;
      if (b.ketigaCount !== a.ketigaCount) return b.ketigaCount - a.ketigaCount;
      return a.kelas.localeCompare(b.kelas);
    });

  const topJohanCount = leaderboard[0]?.johanCount ?? 0;
  const championClasses =
    validSessions > 0 && topJohanCount > 0
      ? leaderboard.filter(
          (item) =>
            item.johanCount === topJohanCount &&
            item.naibCount === leaderboard[0].naibCount &&
            Math.abs(item.averageScore - leaderboard[0].averageScore) < 0.001
        )
      : validSessions > 0 && topJohanCount > 0
        ? [leaderboard[0]]
        : [];

  return {
    year,
    availableYears,
    totalSessions: validSessions,
    championClasses,
    leaderboard,
  };
}


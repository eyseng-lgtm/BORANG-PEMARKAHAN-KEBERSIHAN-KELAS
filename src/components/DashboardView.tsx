import { useMemo, useState } from 'react';
import {
  Award,
  FileDown,
  FolderOpen,
  RefreshCw,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import { APP_YEAR, type ClassScoresMap, type SavedSubmissionRecord } from '../types';
import {
  computeClassRows,
  computeYearlyJohanStats,
  formatMalayDate,
  formatScore,
  getCriteriaAverages,
} from '../utils/scoring';

interface DashboardViewProps {
  currentScores: ClassScoresMap;
  rankUnlocked: boolean;
  history: SavedSubmissionRecord[];
  appsScriptUrl: string;
  isSyncing: boolean;
  onSyncFromSheet: () => Promise<void>;
  onLoadRecord: (rec: SavedSubmissionRecord) => void;
  onRegeneratePdf: (rec: SavedSubmissionRecord) => Promise<void>;
  onDeleteRecord: (id: string) => void;
  onSwitchToForm: () => void;
}

export function DashboardView({
  currentScores,
  rankUnlocked,
  history,
  appsScriptUrl,
  isSyncing,
  onSyncFromSheet,
  onLoadRecord,
  onRegeneratePdf,
  onDeleteRecord,
  onSwitchToForm,
}: DashboardViewProps) {
  const [query, setQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>(APP_YEAR);

  const currentComputed = useMemo(() => computeClassRows(currentScores), [currentScores]);
  const criteriaAvgs = useMemo(() => getCriteriaAverages(currentScores), [currentScores]);
  const yearlyStats = useMemo(
    () => computeYearlyJohanStats(history, selectedYear),
    [history, selectedYear]
  );

  const sortedClasses = useMemo(() => {
    return [...currentComputed.rows]
      .filter((r) => r.hasAnyScore)
      .sort((a, b) => b.total - a.total);
  }, [currentComputed]);

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (r) =>
        r.meta.namaProgram.toLowerCase().includes(q) ||
        r.meta.minggu.toLowerCase().includes(q) ||
        r.meta.guruPenilai.toLowerCase().includes(q)
    );
  }, [history, query]);

  const top1 = sortedClasses.filter((r) => r.rank === 1);
  const top2 = sortedClasses.filter((r) => r.rank === 2);
  const top3 = sortedClasses.filter((r) => r.rank === 3);

  const yearlyLeaderboardRows = useMemo(
    () => yearlyStats.leaderboard.filter((item) => item.sessionsCount > 0),
    [yearlyStats]
  );

  return (
    <div className="space-y-6">
      {/* Johan Terbaik Tahun Semasa Section */}
      <section className="glass-surface rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200/80 px-5 sm:px-6 py-5 bg-white/80">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-gold-700">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-navy-900">
                Johan Terbaik Tahun {yearlyStats.year}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                Dikira secara automatik daripada semua rekod penilaian yang disimpan bagi tahun semasa.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="year-filter" className="text-xs font-semibold text-slate-600">
              Tahun
            </label>
            <select
              id="year-filter"
              value={yearlyStats.year}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="min-h-[40px] rounded-2xl border border-slate-200 bg-white px-3.5 py-1.5 font-mono text-xs font-semibold text-navy-900 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
            >
              {yearlyStats.availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {yearlyStats.totalSessions === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-semibold text-navy-900">
              Belum ada rekod tersimpan bagi tahun {yearlyStats.year}
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Klik <strong>Simpan Data</strong> atau <strong>JANA PDF</strong> di tab Borang untuk merekod markah mingguan. Kelas yang paling kerap menjadi Johan akan dipaparkan di sini secara automatik.
            </p>
            <button
              type="button"
              onClick={onSwitchToForm}
              className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-2xl bg-navy-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-navy-800 cursor-pointer"
            >
              Kembali ke Borang
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 sm:p-6">
            {/* Highlight Champion Card */}
            <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-amber-300/90 bg-gradient-to-br from-amber-50 via-white to-amber-50/40 p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-gold-700">
                    Kelas Johan Terbanyak · {yearlyStats.year}
                  </span>
                  <Trophy className="h-5 w-5 text-gold-600 shrink-0" aria-hidden="true" />
                </div>

                <div className="mt-4">
                  <p className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-navy-900">
                    {yearlyStats.championClasses.length > 0
                      ? yearlyStats.championClasses.map((c) => c.kelas).join(' & ')
                      : '—'}
                  </p>
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    {yearlyStats.championClasses.length > 0 ? (
                      <>
                        Memenangi{' '}
                        <span className="font-mono font-bold text-gold-700">
                          {yearlyStats.championClasses[0].johanCount}x Johan
                        </span>{' '}
                        daripada{' '}
                        <span className="font-mono font-semibold text-navy-900">
                          {yearlyStats.totalSessions}
                        </span>{' '}
                        sesi penilaian
                      </>
                    ) : (
                      'Tiada data pemenang lagi'
                    )}
                  </p>
                </div>
              </div>

              {yearlyStats.championClasses.length > 0 && (
                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-amber-200/80 pt-4">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Purata Tahunan</p>
                    <p className="mt-0.5 font-mono text-xl font-bold text-navy-900 tabular-nums">
                      {formatScore(yearlyStats.championClasses[0].averageScore)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Markah Tertinggi</p>
                    <p className="mt-0.5 font-mono text-xl font-bold text-navy-900 tabular-nums">
                      {formatScore(yearlyStats.championClasses[0].highestScore)}%
                    </p>
                  </div>
                  {yearlyStats.championClasses[0].johanWeeks.length > 0 && (
                    <div className="col-span-2">
                      <p className="text-[11px] font-medium text-slate-500">
                        Minggu Kemenangan Johan
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-700">
                        {yearlyStats.championClasses[0].johanWeeks.join(' · ')}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Yearly Podium Leaderboard Table */}
            <div className="lg:col-span-7 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-navy-900 text-white text-xs font-semibold">
                    <th className="px-4 py-3 text-center w-12">Bil</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-3 py-3 text-center">Johan (#1)</th>
                    <th className="px-3 py-3 text-center">Naib (#2)</th>
                    <th className="px-3 py-3 text-center">Ke-3 (#3)</th>
                    <th className="px-4 py-3 text-right">Purata</th>
                    <th className="px-4 py-3 text-right">Tertinggi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {yearlyLeaderboardRows.slice(0, 6).map((item, idx) => {
                    const isChamp = yearlyStats.championClasses.some(
                      (c) => c.kelas === item.kelas
                    );
                    return (
                      <tr
                        key={item.kelas}
                        className={isChamp ? 'bg-amber-50/55' : 'hover:bg-slate-50/70'}
                      >
                        <td className="px-4 py-2.5 text-center font-mono text-xs font-bold text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-2.5 font-display text-sm font-bold text-navy-900">
                          {item.kelas}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono text-sm font-bold text-gold-700 tabular-nums">
                          {item.johanCount}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono text-sm font-semibold text-slate-700 tabular-nums">
                          {item.naibCount}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono text-sm font-semibold text-teal-700 tabular-nums">
                          {item.ketigaCount}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-sm font-semibold text-navy-900 tabular-nums">
                          {formatScore(item.averageScore)}%
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs font-medium text-slate-600 tabular-nums">
                          {formatScore(item.highestScore)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Top 3 Podium Summary (Current Form Session) */}
      <section className="glass-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-navy-900">
              Keputusan Terbaik Sesi Semasa
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {rankUnlocked && currentComputed.allComplete
                ? 'Kedudukan rasmi dipaparkan berdasarkan laporan PDF terkini.'
                : 'Kedudukan rasmi akan dibuka selepas semua 12 kelas diisi dan butang JANA PDF ditekan.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onSyncFromSheet}
            disabled={isSyncing || !appsScriptUrl.trim()}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-navy-900 transition hover:bg-navy-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            {isSyncing ? 'Menyegerak...' : 'Segerak Google Sheet'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              place: 'Tempat Pertama (Johan)',
              items: top1,
              accent: 'border-amber-300/80 bg-amber-50/70',
              labelColor: 'text-gold-700',
            },
            {
              place: 'Tempat Kedua (Naib Johan)',
              items: top2,
              accent: 'border-slate-300/80 bg-slate-100/70',
              labelColor: 'text-slate-700',
            },
            {
              place: 'Tempat Ketiga',
              items: top3,
              accent: 'border-teal-300/80 bg-teal-50/70',
              labelColor: 'text-teal-700',
            },
          ].map((slot) => (
            <div key={slot.place} className={`rounded-2xl border p-5 ${slot.accent}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${slot.labelColor}`}>{slot.place}</span>
                <Trophy className={`h-4 w-4 ${slot.labelColor}`} aria-hidden="true" />
              </div>
              {rankUnlocked && currentComputed.allComplete && slot.items.length > 0 ? (
                <div className="mt-3">
                  <p className="font-display text-2xl font-bold text-navy-900">
                    {slot.items.map((r) => r.kelas).join(', ')}
                  </p>
                  <p className="mt-1 font-mono text-sm font-medium text-slate-600 tabular-nums">
                    {formatScore(slot.items[0].total)}% / 100%
                  </p>
                </div>
              ) : (
                <div className="mt-3">
                  <p className="font-display text-2xl font-bold text-slate-400">—</p>
                  <p className="mt-1 text-xs text-slate-500">Menunggu janaan PDF</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Two-Column Analytics Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="glass-surface rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <h3 className="text-base font-bold text-navy-900">
            Perbandingan Markah Keseluruhan Kelas
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Berdasarkan markah semasa yang telah dimasukkan (skala 0 – 100%)
          </p>

          {sortedClasses.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-12 text-center">
              <p className="text-sm font-medium text-slate-600">Tiada markah dimasukkan lagi</p>
              <button
                type="button"
                onClick={onSwitchToForm}
                className="mt-3 rounded-2xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Buka Borang Pemarkahan
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {currentComputed.rows.map((row) => {
                const widthPct = Math.max(0, Math.min(100, row.total));
                return (
                  <div key={row.kelas} className="grid grid-cols-[44px_1fr_56px] items-center gap-3">
                    <span className="font-display text-xs font-bold text-navy-900">
                      {row.kelas}
                    </span>
                    <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          rankUnlocked && currentComputed.allComplete && row.rank === 1
                            ? 'bg-gold-600'
                            : row.total >= 85
                              ? 'bg-teal-600'
                              : 'bg-navy-700'
                        }`}
                        style={{ width: `${row.hasAnyScore ? widthPct : 0}%` }}
                      />
                    </div>
                    <span className="text-right font-mono text-xs font-semibold text-slate-700 tabular-nums">
                      {row.hasAnyScore ? `${formatScore(row.total)}%` : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="glass-surface rounded-2xl p-5 sm:p-6 lg:col-span-5">
          <h3 className="text-base font-bold text-navy-900">
            Purata Mengikut Kriteria
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            Pencapaian purata setiap aspek penilaian kebersihan
          </p>

          <div className="space-y-3.5">
            {criteriaAvgs.map((c) => (
              <div key={c.key}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700">{c.label}</span>
                  <span className="font-mono font-semibold text-navy-900 tabular-nums">
                    {formatScore(c.avg)} / {c.max} ({c.pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-navy-800 transition-all duration-300"
                    style={{ width: `${c.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Saved Weekly Records History */}
      <section className="glass-surface rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 sm:p-6 border-b border-slate-200/80">
          <div>
            <h3 className="text-base font-bold text-navy-900">
              Rekod Sejarah Penilaian ({history.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {appsScriptUrl.trim()
                ? 'Rekod disegerakkan dengan Google Sheet serta storan tempatan.'
                : 'Disimpan di storan pelayar sehingga Google Sheet disambungkan.'}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari minggu, program, guru..."
              className="w-full min-h-[42px] rounded-2xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
            />
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              {history.length === 0
                ? 'Belum ada rekod disimpan. Klik Simpan Data atau JANA PDF di tab Borang Pemarkahan.'
                : 'Tiada rekod sepadan dengan carian anda.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200/80">
                  <th className="px-5 py-3.5">Program / Aktiviti</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Minggu</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Tarikh</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Purata</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Sumber</th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {filteredHistory.map((rec) => (
                  <tr key={rec.id} className="hover:bg-navy-50/40 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-navy-900">{rec.meta.namaProgram}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Penilai: {rec.meta.guruPenilai || '-'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap">
                      {rec.meta.minggu || '-'}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-600 whitespace-nowrap">
                      {formatMalayDate(rec.meta.tarikh)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-semibold text-navy-900 tabular-nums whitespace-nowrap">
                      {formatScore(rec.averageTotal)}%
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {rec.source === 'sheet'
                        ? 'Google Sheet'
                        : rec.pendingSync
                          ? 'Belum Segerak'
                          : 'Tempatan'}
                      {rec.pdfGenerated ? ' · PDF' : ''}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoadRecord(rec)}
                          title="Muat semula ke borang"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-navy-50 hover:text-navy-900 cursor-pointer"
                        >
                          <FolderOpen className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRegeneratePdf(rec)}
                          title="Jana PDF semula"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy-900 hover:bg-navy-50 cursor-pointer"
                        >
                          <FileDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec.id)}
                          title="Padam rekod tempatan"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

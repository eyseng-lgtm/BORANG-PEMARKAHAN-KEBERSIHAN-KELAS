import { useMemo, useRef } from 'react';
import {
  CheckCircle2,
  Database,
  Eraser,
  FileDown,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import {
  CLASS_LIST,
  CRITERIA,
  EVALUATOR_LIST,
  FORM_TITLE_MS,
  FORM_TITLE_ZH,
  SCHOOL_NAME_MS,
  SCHOOL_NAME_ZH,
  type ClassName,
  type ClassScoresMap,
  type FormMeta,
  type ScoreValues,
} from '../types';
import {
  computeClassRows,
  formatScore,
  getCriteriaAverages,
} from '../utils/scoring';

interface ScoringFormViewProps {
  meta: FormMeta;
  onMetaChange: (next: FormMeta) => void;
  scoresMap: ClassScoresMap;
  onScoreChange: (kelas: ClassName, field: keyof ScoreValues, value: string) => void;
  rankUnlocked: boolean;
  onSaveData: () => Promise<void>;
  onGeneratePdf: () => Promise<void>;
  onFillSample: () => void;
  onClearAll: () => void;
  isSaving: boolean;
  isGeneratingPdf: boolean;
}

export function ScoringFormView({
  meta,
  onMetaChange,
  scoresMap,
  onScoreChange,
  rankUnlocked,
  onSaveData,
  onGeneratePdf,
  onFillSample,
  onClearAll,
  isSaving,
  isGeneratingPdf,
}: ScoringFormViewProps) {
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const computed = useMemo(() => computeClassRows(scoresMap), [scoresMap]);
  const criteriaAvgs = useMemo(() => getCriteriaAverages(scoresMap), [scoresMap]);
  const showOfficialRank = rankUnlocked && computed.allComplete;

  function focusCell(rowIdx: number, colIdx: number) {
    if (rowIdx < 0 || rowIdx >= CLASS_LIST.length) return;
    if (colIdx < 0 || colIdx >= CRITERIA.length) return;
    const key = `${CLASS_LIST[rowIdx]}-${CRITERIA[colIdx].key}`;
    const target = inputRefs.current[key];
    if (target) {
      target.focus();
      target.select();
    }
  }

  function handleCellKeyDown(
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number
  ) {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      focusCell(rowIdx + 1, colIdx);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusCell(rowIdx - 1, colIdx);
    } else if (e.key === 'ArrowRight' && e.currentTarget.selectionStart === e.currentTarget.value.length) {
      e.preventDefault();
      focusCell(rowIdx, colIdx + 1);
    } else if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) {
      e.preventDefault();
      focusCell(rowIdx, colIdx - 1);
    }
  }

  return (
    <div className="space-y-6">
      {/* Glassmorphism KPI Summary Row */}
      <section aria-label="Ringkasan statistik pemarkahan" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="glass-stat rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600">Kelas Lengkap</span>
            <Users className="h-4 w-4 text-navy-700 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-navy-900 tabular-nums">
              {computed.completedCount}
            </span>
            <span className="text-sm font-medium text-slate-500 tabular-nums">/ {CLASS_LIST.length}</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {computed.allComplete ? 'Semua markah lengkap' : `${CLASS_LIST.length - computed.completedCount} kelas lagi`}
          </p>
        </div>

        <div className="glass-stat rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600">Purata Markah</span>
            <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-navy-900 tabular-nums">
              {computed.completedCount > 0 || computed.averageTotal > 0
                ? formatScore(computed.averageTotal)
                : '0'}
            </span>
            <span className="text-sm font-medium text-slate-500">%</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Kiraan automatik langsung</p>
        </div>

        <div className="glass-stat rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600">Markah Tertinggi</span>
            <Trophy className="h-4 w-4 text-gold-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-1">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-navy-900 tabular-nums">
              {computed.highestTotal > 0 ? formatScore(computed.highestTotal) : '0'}
            </span>
            <span className="text-sm font-medium text-slate-500">%</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {showOfficialRank && computed.topClasses.length > 0
              ? `Johan: ${computed.topClasses.join(', ')}`
              : 'Didahului selepas Jana PDF'}
          </p>
        </div>

        <div className="glass-stat rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600">Status Kedudukan</span>
            <FileDown className="h-4 w-4 text-navy-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2.5">
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-navy-900">
              {showOfficialRank ? 'Rasmi' : computed.allComplete ? 'Sedia PDF' : 'Menunggu'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {showOfficialRank
              ? 'Kedudukan telah dipaparkan'
              : computed.allComplete
                ? 'Klik Jana PDF untuk papar'
                : 'Isi semua 12 kelas dahulu'}
          </p>
        </div>
      </section>

      {/* Main Official Full-Width Scoring Sheet Card */}
      <section className="glass-surface rounded-2xl overflow-hidden">
        {/* Official Bilingual Sheet Header + Quick Actions */}
        <div className="border-b border-slate-200 bg-white px-5 sm:px-8 pt-6 pb-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-teal-700">
                {SCHOOL_NAME_ZH} · {FORM_TITLE_ZH}
              </p>
              <h2 className="mt-0.5 font-display text-lg sm:text-xl font-bold text-navy-900">
                {FORM_TITLE_MS}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {SCHOOL_NAME_MS} — Klik mana-mana petak untuk menaip markah terus (tekan Enter / anak panah untuk berpindah petak).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onFillSample}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-navy-900 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-teal-600" aria-hidden="true" />
                Isi Contoh
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 whitespace-nowrap cursor-pointer"
              >
                <Eraser className="h-4 w-4" aria-hidden="true" />
                Kosongkan
              </button>
            </div>
          </div>

          {/* Metadata Strip inside Sheet Header */}
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-5 border-t border-slate-100">
            <div className="md:col-span-2">
              <label htmlFor="namaProgram" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Program / Aktiviti (Nama Fail PDF)
              </label>
              <input
                id="namaProgram"
                type="text"
                value={meta.namaProgram}
                onChange={(e) => onMetaChange({ ...meta, namaProgram: e.target.value })}
                placeholder="Contoh: Pertandingan Kebersihan Kelas Minggu 1"
                className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
            </div>
            <div>
              <label htmlFor="minggu" className="block text-xs font-semibold text-slate-700 mb-1.5">
                周次 / Minggu
              </label>
              <input
                id="minggu"
                type="text"
                value={meta.minggu}
                onChange={(e) => onMetaChange({ ...meta, minggu: e.target.value })}
                placeholder="Contoh: Minggu 1"
                className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition focus:bg-white focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
            </div>
            <div>
              <label htmlFor="tarikh" className="block text-xs font-semibold text-slate-700 mb-1.5">
                日期 / Tarikh
              </label>
              <input
                id="tarikh"
                type="date"
                value={meta.tarikh}
                onChange={(e) => onMetaChange({ ...meta, tarikh: e.target.value })}
                className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-2 text-sm font-medium text-slate-900 transition focus:bg-white focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
            </div>
          </div>
        </div>

        {/* ONE LARGE, CRYSTAL-CLEAR FULL-GRID TABLE (Always Visible Across All Viewports) */}
        <div className="p-3 sm:p-5 bg-slate-50/50">
          <div className="overflow-x-auto rounded-2xl border-2 border-navy-900/90 bg-white shadow-xs">
            <table className="w-full min-w-[980px] border-collapse text-center">
              <thead>
                <tr className="bg-navy-900 text-white border-b-2 border-navy-900">
                  <th className="sticky left-0 z-20 bg-navy-900 px-4 py-4 border-r border-white/20 w-[86px]">
                    <span className="block text-sm font-bold leading-snug">班级</span>
                    <span className="block text-xs font-semibold text-white/90 mt-1">Kelas</span>
                  </th>
                  {CRITERIA.map((c) => (
                    <th
                      key={c.key}
                      className="px-2.5 py-4 border-r border-white/20 min-w-[114px] align-middle"
                    >
                      <span className="block text-sm font-bold leading-snug">{c.labelZh}</span>
                      <span className="block text-xs font-semibold text-white/95 mt-1 leading-tight">
                        {c.labelMs}
                      </span>
                      <span className="mt-1.5 inline-block font-mono text-xs font-semibold text-teal-200 tabular-nums">
                        /{c.max} ({c.max}%)
                      </span>
                    </th>
                  ))}
                  <th className="px-3 py-4 border-r border-white/20 bg-navy-800 min-w-[132px]">
                    <span className="block text-sm font-bold leading-snug">总分</span>
                    <span className="block text-xs font-semibold text-white/95 mt-1 leading-tight">
                      Markah<br />Keseluruhan
                    </span>
                    <span className="mt-1 inline-block font-mono text-xs font-semibold text-teal-200 tabular-nums">
                      /100 (100%)
                    </span>
                  </th>
                  <th className="px-3 py-4 bg-navy-800 min-w-[112px]">
                    <span className="block text-sm font-bold leading-snug">名次</span>
                    <span className="block text-xs font-semibold text-white/95 mt-1 leading-tight">
                      Kedudukan
                    </span>
                  </th>
                </tr>
              </thead>

              <tbody>
                {computed.rows.map((row, rowIdx) => {
                  const isEven = rowIdx % 2 === 0;
                  const isTop1 = showOfficialRank && row.rank === 1;
                  const isTop2 = showOfficialRank && row.rank === 2;
                  const isTop3 = showOfficialRank && row.rank === 3;

                  const rowBg = isTop1
                    ? 'bg-amber-50/60'
                    : isEven
                      ? 'bg-white'
                      : 'bg-slate-50/70';

                  return (
                    <tr
                      key={row.kelas}
                      className={`border-b border-slate-300 transition-colors hover:bg-navy-50/45 ${rowBg}`}
                    >
                      {/* Sticky Class Name Cell */}
                      <td className="sticky left-0 z-10 h-14 px-3 border-r-2 border-slate-300 font-display text-base font-extrabold text-navy-900 bg-inherit">
                        {row.kelas}
                      </td>

                      {/* Seamless Full-Cell Editable Scoring Inputs with /max hint */}
                      {CRITERIA.map((c, colIdx) => {
                        const cellKey = `${row.kelas}-${c.key}`;
                        const value = row.scores[c.key];
                        return (
                          <td
                            key={c.key}
                            className="p-0 border-r border-slate-300 focus-within:bg-blue-50/70 focus-within:relative focus-within:z-10"
                          >
                            <div className="flex h-14 w-full items-center justify-center px-2.5 focus-within:ring-2 focus-within:ring-inset focus-within:ring-navy-700">
                              <input
                                ref={(el) => {
                                  inputRefs.current[cellKey] = el;
                                }}
                                type="text"
                                inputMode="decimal"
                                aria-label={`${row.kelas} ${c.labelMs} (markah penuh ${c.max})`}
                                value={value}
                                placeholder="0"
                                onFocus={(e) => e.currentTarget.select()}
                                onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                                onChange={(e) => onScoreChange(row.kelas, c.key, e.target.value)}
                                className="w-12 bg-transparent text-right font-mono text-base font-bold text-slate-900 placeholder:text-slate-300 tabular-nums focus:outline-none"
                              />
                              <span
                                aria-hidden="true"
                                className="ml-0.5 select-none font-mono text-xs font-medium text-slate-400 tabular-nums shrink-0"
                              >
                                /{c.max}
                              </span>
                            </div>
                          </td>
                        );
                      })}

                      {/* Auto-Calculated Total Score Cell */}
                      <td className="h-14 px-3 border-r border-slate-300 bg-navy-50/55">
                        <span
                          className={`font-mono text-base font-bold tabular-nums ${
                            row.hasAnyScore ? 'text-navy-900' : 'text-slate-300'
                          }`}
                        >
                          {row.hasAnyScore ? formatScore(row.total) : '—'}
                        </span>
                        {row.hasAnyScore && (
                          <span className="ml-0.5 font-mono text-xs font-medium text-slate-400 tabular-nums">
                            /100
                          </span>
                        )}
                      </td>

                      {/* Official Rank Cell (Unlocks after all filled & PDF generated) */}
                      <td className="h-14 px-2">
                        {showOfficialRank && row.rank !== null ? (
                          <span
                            className={`font-mono text-sm font-extrabold tabular-nums ${
                              isTop1
                                ? 'text-gold-700'
                                : isTop2
                                  ? 'text-slate-700'
                                  : isTop3
                                    ? 'text-teal-700'
                                    : 'text-slate-700'
                            }`}
                          >
                            {isTop1 ? '1 (Johan)' : isTop2 ? '2 (Naib)' : isTop3 ? '3 (Ke-3)' : row.rank}
                          </span>
                        ) : (
                          <span className="font-mono text-sm text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Average Summary Footer Row */}
              <tfoot>
                <tr className="bg-navy-100/80 border-t-2 border-navy-900/80 font-bold text-navy-900">
                  <td className="sticky left-0 z-10 h-13 px-2 border-r-2 border-slate-300 bg-navy-100 text-xs font-extrabold">
                    平均<br />Purata
                  </td>
                  {criteriaAvgs.map((avg) => (
                    <td
                      key={avg.key}
                      className="h-13 px-2 border-r border-slate-300 font-mono text-sm font-bold tabular-nums"
                    >
                      {computed.completedCount > 0 || avg.avg > 0 ? formatScore(avg.avg) : '—'}
                    </td>
                  ))}
                  <td className="h-13 px-2 border-r border-slate-300 font-mono text-base font-extrabold text-navy-900 tabular-nums">
                    {computed.completedCount > 0 || computed.averageTotal > 0
                      ? `${formatScore(computed.averageTotal)}%`
                      : '—'}
                  </td>
                  <td className="h-13 px-2 font-mono text-xs font-semibold text-slate-600">
                    {showOfficialRank ? 'Rasmi' : 'Belum Dijana'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="mt-2.5 text-[11px] text-slate-500 sm:hidden text-center">
            Leret jadual ke kiri atau kanan untuk melihat semua lajur kriteria.
          </p>
        </div>

        {/* Evaluator Signature Field mirroring official form bottom */}
        <div className="border-t border-slate-200 bg-white px-5 sm:px-8 py-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl">
            <div>
              <label htmlFor="guruPenilai" className="block text-xs font-semibold text-slate-700 mb-1.5">
                评分老师 / Nama Guru Penilai
              </label>
              <select
                id="guruPenilai"
                value={meta.guruPenilai}
                onChange={(e) => onMetaChange({ ...meta, guruPenilai: e.target.value })}
                className="w-full min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-2.5 text-sm font-semibold text-slate-900 transition focus:bg-white focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15 cursor-pointer"
              >
                <option value="">— Pilih Nama Guru Penilai —</option>
                {EVALUATOR_LIST.map((teacher) => (
                  <option key={teacher} value={teacher}>
                    {teacher}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col justify-end">
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
                Tip: Gunakan kekunci <span className="font-mono font-semibold text-navy-900">Enter</span> atau anak panah untuk menaip markah dengan pantas seperti Excel.
              </div>
            </div>
          </div>
        </div>

        {/* Primary Action Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-200/80 bg-slate-50/80 px-5 sm:px-8 py-5">
          <div className="text-xs sm:text-sm text-slate-600">
            {computed.allComplete ? (
              <span>
                Semua <strong>12 kelas</strong> telah lengkap. Klik <strong>JANA PDF</strong> untuk menghantar laporan satu muka surat terus ke Google Drive dan memaparkan kedudukan rasmi.
              </span>
            ) : (
              <span>
                Lengkapkan <strong>{CLASS_LIST.length - computed.completedCount} kelas</strong> lagi untuk memaparkan kedudukan rasmi selepas laporan PDF dijana.
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onSaveData}
              disabled={isSaving}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl border border-navy-800/20 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 transition hover:bg-navy-50 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="h-4 w-4 text-teal-600" aria-hidden="true" />
              {isSaving ? 'Menyimpan...' : 'Simpan Data'}
            </button>
            <button
              type="button"
              onClick={onGeneratePdf}
              disabled={isGeneratingPdf}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-800 active:scale-[0.99] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              {isGeneratingPdf ? 'Menjana PDF...' : 'JANA PDF'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

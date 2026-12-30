import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CRITERIA,
  FORM_TITLE_MS,
  FORM_TITLE_ZH,
  SCHOOL_LOGO_URL,
  SCHOOL_NAME_MS,
  SCHOOL_NAME_ZH,
  type ClassScoresMap,
  type FormMeta,
} from '../types';
import {
  computeClassRows,
  formatMalayDate,
  formatScore,
  sanitizeFilename,
} from './scoring';

async function loadImageElement(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const timer = window.setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

function drawFallbackCrest(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  // Shield crest
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.04);
  ctx.lineTo(size * 0.92, size * 0.2);
  ctx.lineTo(size * 0.86, size * 0.62);
  ctx.quadraticCurveTo(size * 0.5, size * 0.96, size * 0.5, size * 0.96);
  ctx.quadraticCurveTo(size * 0.14, size * 0.62, size * 0.14, size * 0.62);
  ctx.lineTo(size * 0.08, size * 0.2);
  ctx.closePath();
  ctx.fillStyle = '#102542';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#d97706';
  ctx.stroke();

  // Inner emblem text
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.round(size * 0.24)}px "Noto Sans SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('中华', size * 0.5, size * 0.44);
  ctx.fillStyle = '#fde68a';
  ctx.font = `700 ${Math.round(size * 0.14)}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText('CHB', size * 0.5, size * 0.67);
  ctx.restore();
}

/**
 * Renders the bilingual school letterhead (including Chinese characters + logo)
 * as a high-DPI PNG so jsPDF prints crisp CJK characters with zero font garbling.
 */
async function renderLetterheadDataUrl(): Promise<string> {
  const width = 1600;
  const height = 230;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Subtle top official bar
  ctx.fillStyle = '#102542';
  ctx.fillRect(0, 0, width, 10);

  // Load school logo
  const logoImg = await loadImageElement(SCHOOL_LOGO_URL);
  const logoSize = 152;
  const logoX = 36;
  const logoY = 38;

  if (logoImg) {
    try {
      const ratio = Math.min(logoSize / logoImg.naturalWidth, logoSize / logoImg.naturalHeight);
      const drawW = logoImg.naturalWidth * ratio;
      const drawH = logoImg.naturalHeight * ratio;
      ctx.drawImage(
        logoImg,
        logoX + (logoSize - drawW) / 2,
        logoY + (logoSize - drawH) / 2,
        drawW,
        drawH
      );
    } catch {
      drawFallbackCrest(ctx, logoX, logoY, logoSize);
    }
  } else {
    drawFallbackCrest(ctx, logoX, logoY, logoSize);
  }

  // Centered bilingual official school header
  const textCenterX = width / 2 + 30;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#102542';
  ctx.font = '700 44px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(SCHOOL_NAME_ZH, textCenterX, 58);

  ctx.fillStyle = '#0f766e';
  ctx.font = '700 22px "Plus Jakarta Sans", "Helvetica", sans-serif';
  ctx.fillText(`${SCHOOL_NAME_MS}  ·  BAU, SARAWAK  ·  TAHUN 2027`, textCenterX, 100);

  ctx.fillStyle = '#1e293b';
  ctx.font = '600 32px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(FORM_TITLE_ZH, textCenterX, 144);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 25px "Plus Jakarta Sans", "Helvetica", sans-serif';
  ctx.fillText(FORM_TITLE_MS, textCenterX, 185);

  // Double hairline official divider
  ctx.fillStyle = '#102542';
  ctx.fillRect(0, height - 10, width, 4);
  ctx.fillStyle = '#0d9488';
  ctx.fillRect(0, height - 4, width, 2);

  return canvas.toDataURL('image/png');
}

export interface GeneratedPdfResult {
  filename: string;
  base64: string;
  blob: Blob;
}

export async function generateCleanlinessPDF(
  meta: FormMeta,
  scoresMap: ClassScoresMap,
  shouldDownload = false
): Promise<GeneratedPdfResult> {
  // Explicitly initialize jsPDF as requested
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2;

  // Outer official document border frame
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.rect(8, 8, pageWidth - 16, pageHeight - 16);

  // 1. Crisp Bilingual Official Letterhead
  const letterheadUrl = await renderLetterheadDataUrl();
  if (letterheadUrl) {
    doc.addImage(letterheadUrl, 'PNG', marginX, 12, contentWidth, 27);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(16, 37, 66);
    doc.text(SCHOOL_NAME_MS, pageWidth / 2, 20, { align: 'center' });
    doc.setFontSize(11);
    doc.text(FORM_TITLE_MS, pageWidth / 2, 28, { align: 'center' });
    doc.setDrawColor(16, 37, 66);
    doc.setLineWidth(0.6);
    doc.line(marginX, 34, pageWidth - marginX, 34);
  }

  // 2. Metadata Strip (Minggu, Nama Program, Tarikh, Guru Penilai)
  const metaY = 44;
  doc.setFillColor(242, 246, 251);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.roundedRect(marginX, metaY, contentWidth, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text('NAMA PROGRAM / AKTIVITI', marginX + 4, metaY + 5.5);
  doc.text('MINGGU', marginX + 114, metaY + 5.5);
  doc.text('TARIKH PENILAIAN', marginX + 148, metaY + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(16, 37, 66);
  const programText = (meta.namaProgram || 'Pertandingan Kebersihan Kelas').slice(0, 56);
  doc.text(programText, marginX + 4, metaY + 11.8);
  doc.text(meta.minggu || '-', marginX + 114, metaY + 11.8);
  doc.text(formatMalayDate(meta.tarikh), marginX + 148, metaY + 11.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Guru Penilai: ${meta.guruPenilai || '-'}`, marginX + 4, metaY + 16);

  // 3. Scoring Table via jspdf-autotable
  const computed = computeClassRows(scoresMap);

  const head = [
    [
      'Kelas',
      'Lantai\n(/30 · 30%)',
      'Papan\nPutih\n(/10 · 10%)',
      'Kerusi /\nMeja\n(/20 · 20%)',
      'Tingkap\n(/10 · 10%)',
      'Bakul\nSampah\n(/10 · 10%)',
      'Papan\nKenyataan\n(/10 · 10%)',
      'Hiasan\nKelas\n(/10 · 10%)',
      'Markah\nKeseluruhan\n(/100)',
      'Kedudukan',
    ],
  ];

  const body = computed.rows.map((row) => [
    row.kelas,
    row.scores.lantai || '-',
    row.scores.papanPutih || '-',
    row.scores.kerusiMeja || '-',
    row.scores.tingkap || '-',
    row.scores.bakulSampah || '-',
    row.scores.papanKenyataan || '-',
    row.scores.hiasanKelas || '-',
    row.hasAnyScore ? formatScore(row.total) : '-',
    row.rank !== null ? `#${row.rank}` : '-',
  ]);

  // Average footer row
  const avgCells = CRITERIA.map((c) => {
    const vals = computed.rows
      .map((r) => parseFloat(r.scores[c.key]))
      .filter((v) => Number.isFinite(v));
    if (vals.length === 0) return '-';
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    return formatScore(mean);
  });

  const foot = [
    [
      'PURATA',
      ...avgCells,
      computed.completedCount > 0 ? formatScore(computed.averageTotal) : '-',
      '-',
    ],
  ];

  autoTable(doc, {
    startY: 67,
    margin: { left: marginX, right: marginX },
    head,
    body,
    foot,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.8,
      cellPadding: { top: 3.8, right: 2, bottom: 3.8, left: 2 },
      textColor: [15, 23, 42],
      lineColor: [148, 163, 184],
      lineWidth: 0.2,
      halign: 'center',
      valign: 'middle',
    },
    headStyles: {
      fillColor: [16, 37, 66],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.7,
      cellPadding: { top: 3.6, right: 1.5, bottom: 3.6, left: 1.5 },
      lineColor: [16, 37, 66],
    },
    footStyles: {
      fillColor: [229, 237, 247],
      textColor: [16, 37, 66],
      fontStyle: 'bold',
      fontSize: 8.5,
      lineColor: [100, 116, 139],
      lineWidth: 0.25,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 16, fillColor: [241, 245, 249] },
      1: { cellWidth: 17 },
      2: { cellWidth: 17 },
      3: { cellWidth: 18 },
      4: { cellWidth: 17 },
      5: { cellWidth: 18 },
      6: { cellWidth: 19 },
      7: { cellWidth: 18 },
      8: { fontStyle: 'bold', cellWidth: 24, textColor: [16, 37, 66] },
      9: { fontStyle: 'bold', cellWidth: 22 },
    },
    didParseCell: (data) => {
      if (data.section === 'body') {
        const rowObj = computed.rows[data.row.index];
        // Subtle highlight for Top 3 ranked classes
        if (rowObj && rowObj.rank === 1 && rowObj.isComplete) {
          if (data.column.index === 9 || data.column.index === 8) {
            data.cell.styles.fillColor = [254, 243, 199];
            data.cell.styles.textColor = [146, 64, 14];
          }
        } else if (rowObj && rowObj.rank === 2 && rowObj.isComplete) {
          if (data.column.index === 9) {
            data.cell.styles.fillColor = [226, 232, 240];
            data.cell.styles.textColor = [30, 41, 59];
          }
        } else if (rowObj && rowObj.rank === 3 && rowObj.isComplete) {
          if (data.column.index === 9) {
            data.cell.styles.fillColor = [255, 237, 213];
            data.cell.styles.textColor = [154, 52, 18];
          }
        }
      }
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable?.finalY ?? 195;

  // 4. Official Podium Summary Box (Top 3)
  const podiumY = Math.min(finalY + 7, 224);
  const top1 = computed.rows.filter((r) => r.rank === 1 && r.hasAnyScore);
  const top2 = computed.rows.filter((r) => r.rank === 2 && r.hasAnyScore);
  const top3 = computed.rows.filter((r) => r.rank === 3 && r.hasAnyScore);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(16, 37, 66);
  doc.text('RINGKASAN KEPUTUSAN TERBAIK', marginX, podiumY);

  const boxGap = 4;
  const boxW = (contentWidth - boxGap * 2) / 3;
  const boxY = podiumY + 2.5;
  const boxH = 19;

  const podiumItems = [
    {
      title: 'TEMPAT PERTAMA (JOHAN)',
      classes: top1.map((r) => `${r.kelas} (${formatScore(r.total)}%)`).join(', ') || '-',
      bg: [255, 251, 235] as [number, number, number],
      border: [217, 119, 6] as [number, number, number],
      text: [146, 64, 14] as [number, number, number],
    },
    {
      title: 'TEMPAT KEDUA (NAIB JOHAN)',
      classes: top2.map((r) => `${r.kelas} (${formatScore(r.total)}%)`).join(', ') || '-',
      bg: [241, 245, 249] as [number, number, number],
      border: [100, 116, 139] as [number, number, number],
      text: [30, 41, 59] as [number, number, number],
    },
    {
      title: 'TEMPAT KETIGA',
      classes: top3.map((r) => `${r.kelas} (${formatScore(r.total)}%)`).join(', ') || '-',
      bg: [240, 253, 250] as [number, number, number],
      border: [13, 148, 136] as [number, number, number],
      text: [15, 118, 110] as [number, number, number],
    },
  ];

  podiumItems.forEach((item, idx) => {
    const x = marginX + idx * (boxW + boxGap);
    doc.setFillColor(...item.bg);
    doc.setDrawColor(...item.border);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, boxY, boxW, boxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...item.text);
    doc.text(item.title, x + boxW / 2, boxY + 6.5, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(item.classes, x + boxW / 2, boxY + 13.5, { align: 'center', maxWidth: boxW - 4 });
  });

  // 5. Official Signature & Verification Section
  const sigY = boxY + boxH + 14;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.line(marginX, sigY - 5, pageWidth - marginX, sigY - 5);

  const leftColX = marginX + 2;
  const rightColX = pageWidth / 2 + 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Disediakan & Dinilai oleh:', leftColX, sigY);
  doc.text('Disahkan oleh:', rightColX, sigY);

  // Signature lines
  doc.setDrawColor(71, 85, 105);
  doc.setLineWidth(0.3);
  doc.line(leftColX, sigY + 15, leftColX + 74, sigY + 15);
  doc.line(rightColX, sigY + 15, rightColX + 74, sigY + 15);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Nama Guru Penilai: ${meta.guruPenilai || '____________________'}`, leftColX, sigY + 20);
  doc.text('Guru Besar / PK HEM', rightColX, sigY + 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Tarikh: ${formatMalayDate(meta.tarikh)}`, leftColX, sigY + 25.5);
  doc.text('SJKC Chung Hua Bau, Sarawak', rightColX, sigY + 25.5);

  // Footer note inside page border
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  const generatedStamp = new Date().toLocaleString('ms-MY');
  doc.text(
    `Dokumen Rasmi Dalaman · ${SCHOOL_NAME_MS} · Dijana pada ${generatedStamp}`,
    marginX,
    pageHeight - 11
  );
  doc.text('Muka Surat 1 / 1', pageWidth - marginX, pageHeight - 11, { align: 'right' });

  const filename = `${sanitizeFilename(meta.namaProgram)}.pdf`;
  const dataUri = doc.output('datauristring');
  const base64 = dataUri.split(',')[1] ?? '';
  const blob = doc.output('blob');

  // Only trigger local download when explicitly requested
  if (shouldDownload) {
    doc.save(filename);
  }

  return { filename, base64, blob };
}

import {
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_SHEET_ID,
  GOOGLE_SHEET_HEADERS,
} from '../types';

export function buildAppsScriptCode(
  sheetId = DEFAULT_SHEET_ID,
  driveFolderId = DEFAULT_DRIVE_FOLDER_ID
): string {
  const cleanSheetId = (sheetId.trim() || DEFAULT_SHEET_ID).split('?')[0];
  const cleanDriveId = (driveFolderId.trim() || DEFAULT_DRIVE_FOLDER_ID).split('?')[0];
  const headersLiteral = JSON.stringify(GOOGLE_SHEET_HEADERS);

  return `/**
 * Google Apps Script — Borang Pemarkahan Pertandingan Kebersihan Kelas (Tahun 2027)
 * SJKC Chung Hua Bau (石隆门中华公学)
 *
 * Fungsi:
 * 1. doGet(e)  -> Mengambil semua rekod daripada Google Sheet untuk auto-sync Dashboard.
 * 2. doPost(e) -> Menyimpan markah 12 kelas ke Google Sheet & memuat naik PDF ke Google Drive.
 * 3. setup()   -> Menulis baris header secara automatik & menguji kebenaran Sheet/Drive.
 */

const SHEET_ID = '${cleanSheetId}';
const DRIVE_FOLDER_ID = '${cleanDriveId}';
const SHEET_NAME = 'Markah_2027';

const HEADERS = ${headersLiteral};

/**
 * Jalankan fungsi ini SEKALI dari editor Apps Script untuk mencipta
 * header di sel A1 dan mengesahkan akses Google Sheet & Google Drive.
 */
function setup() {
  const sheet = getTargetSheet_();
  ensureHeaders_(sheet);
  const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  Logger.log('Berjaya! Sheet: ' + sheet.getName() + ' | Drive Folder: ' + folder.getName());
}

/**
 * Endpoint GET untuk mengambil data dari Google Sheet (Dashboard Auto-Sync).
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'getAll';
    const sheet = getTargetSheet_();
    ensureHeaders_(sheet);

    if (action === 'ping') {
      const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
      return jsonResponse_({
        ok: true,
        message: 'Sambungan berjaya.',
        sheetName: sheet.getName(),
        folderName: folder.getName()
      });
    }

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return jsonResponse_({ ok: true, count: 0, rows: [] });
    }

    const values = sheet.getRange(1, 1, lastRow, HEADERS.length).getValues();
    const headerRow = values[0];
    const rows = [];

    for (let i = 1; i < values.length; i++) {
      const rawRow = values[i];
      if (!rawRow || rawRow.every(cell => cell === '' || cell === null)) continue;
      const obj = {};
      for (let j = 0; j < headerRow.length; j++) {
        const key = String(headerRow[j] || HEADERS[j]).trim();
        let val = rawRow[j];
        if (val instanceof Date) {
          val = key === 'Tarikh_Simpan'
            ? val.toISOString()
            : Utilities.formatDate(val, Session.getScriptTimeZone() || 'Asia/Kuching', 'yyyy-MM-dd');
        }
        obj[key] = val;
      }
      rows.push(obj);
    }

    return jsonResponse_({ ok: true, count: rows.length, rows: rows });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

/**
 * Endpoint POST untuk menyimpan markah ke Google Sheet & memuat naik PDF ke Google Drive.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'Tiada data dihantar (postData kosong).' });
    }

    const payload = JSON.parse(e.postData.contents);
    const action = payload.action || '';

    // 1. SIMPAN DATA MARKAH KE GOOGLE SHEET
    if (action === 'saveScores') {
      const sheet = getTargetSheet_();
      ensureHeaders_(sheet);

      const rows = Array.isArray(payload.rows) ? payload.rows : [];
      if (rows.length === 0) {
        return jsonResponse_({ ok: false, error: 'Tiada baris markah untuk disimpan.' });
      }

      // Elakkan duplikasi jika Rekod_ID sama dihantar semula (cth: Simpan -> Jana PDF)
      const recordId = String(payload.recordId || '');
      if (recordId) {
        deleteRowsByRecordId_(sheet, recordId);
      }

      // Pastikan setiap baris tepat 17 lajur
      const normalized = rows.map(row => {
        const arr = [];
        for (let i = 0; i < HEADERS.length; i++) {
          arr.push(row[i] !== undefined && row[i] !== null ? row[i] : '');
        }
        return arr;
      });

      const startRow = sheet.getLastRow() + 1;
      const targetRange = sheet.getRange(startRow, 1, normalized.length, HEADERS.length);
      // Kekalkan lajur Tarikh_Simpan (B) & Tarikh_Penilaian (E) sebagai teks supaya masa tidak terpotong
      sheet.getRange(startRow, 2, normalized.length, 1).setNumberFormat('@');
      sheet.getRange(startRow, 5, normalized.length, 1).setNumberFormat('@');
      targetRange.setValues(normalized);

      return jsonResponse_({
        ok: true,
        message: normalized.length + ' baris markah berjaya disimpan ke Google Sheet.',
        recordId: recordId,
        insertedRows: normalized.length
      });
    }

    // 1B. PADAM REKOD DARI GOOGLE SHEET
    if (action === 'deleteRecord') {
      const sheet = getTargetSheet_();
      const recordId = String(payload.recordId || '').trim();
      if (!recordId) {
        return jsonResponse_({ ok: false, error: 'Rekod_ID kosong.' });
      }
      deleteRowsByRecordId_(sheet, recordId);
      return jsonResponse_({
        ok: true,
        message: 'Rekod berjaya dipadam daripada Google Sheet.',
        recordId: recordId
      });
    }

    // 2. MUAT NAIK LAPORAN PDF KE GOOGLE DRIVE
    if (action === 'uploadPdf') {
      const base64Data = String(payload.base64 || '');
      if (!base64Data) {
        return jsonResponse_({ ok: false, error: 'Data base64 PDF kosong.' });
      }

      const rawFilename = String(payload.filename || 'Borang_Pemarkahan_Kebersihan_Kelas.pdf');
      const filename = rawFilename.toLowerCase().endsWith('.pdf')
        ? rawFilename
        : rawFilename + '.pdf';

      const cleanBase64 = base64Data.indexOf(',') >= 0
        ? base64Data.split(',')[1]
        : base64Data;

      const bytes = Utilities.base64Decode(cleanBase64);
      const blob = Utilities.newBlob(bytes, 'application/pdf', filename);

      const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
      const file = folder.createFile(blob);

      return jsonResponse_({
        ok: true,
        message: 'PDF berjaya dimuat naik ke Google Drive.',
        filename: file.getName(),
        fileId: file.getId(),
        url: file.getUrl()
      });
    }

    return jsonResponse_({ ok: false, error: 'Tindakan tidak dikenali: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err && err.message ? err.message : String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ==================== HELPER DALAMAN ==================== */

function getTargetSheet_() {
  const cleanId = String(SHEET_ID || '').trim().split('?')[0];
  let ss = null;
  let openErr = null;

  if (cleanId) {
    try {
      ss = SpreadsheetApp.openById(cleanId);
    } catch (err) {
      openErr = err;
    }
  }

  // Fallback jika Apps Script dibuka terus dari dalam Google Sheet (Extensions -> Apps Script)
  if (!ss) {
    try {
      ss = SpreadsheetApp.getActiveSpreadsheet();
    } catch (err) {
      ss = null;
    }
  }

  if (!ss) {
    const detail = openErr && openErr.message ? ' (' + openErr.message + ')' : '';
    throw new Error(
      'Tidak dapat membuka Google Sheet dengan ID "' + cleanId + '"' + detail +
      '. Pastikan ID diambil daripada URL Google Sheet asli: https://docs.google.com/spreadsheets/d/ID_DI_SINI/edit (bukan folder Google Drive atau fail .xlsx).'
    );
  }

  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.getSheets()[0];
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
    }
  }
  return sheet;
}

function ensureHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return;
  }

  const firstRow = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  const isEmptyHeader = firstRow.every(cell => cell === '' || cell === null);
  if (isEmptyHeader) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
}

function deleteRowsByRecordId_(sheet, recordId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]).trim() === recordId) {
      sheet.deleteRow(i + 2);
    }
  }
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
`;
}

/**
 * ============================================================
 *  KEUANGAN KELUARGA — Backend Google Apps Script
 * ============================================================
 *  Semua data otomatis tersimpan di Google Drive Anda:
 *   📁 Google Drive / Keuangan Keluarga /
 *      ├─ Keuangan Keluarga — Data   (Google Sheets: database utama)
 *      ├─ Backup /                    (salinan JSON harian, 30 terakhir)
 *      └─ Ekspor /                    (file CSV hasil ekspor)
 *
 *  Cara pasang: lihat keuangan/README.md
 * ============================================================
 */

// 🔐 PIN untuk membuka aplikasi. Kosongkan ('') jika tidak ingin pakai PIN.
//    Sangat disarankan diisi jika web app dibagikan ("Anyone with Google account").
const APP_PIN = '';

const APP_NAME = 'Keuangan Keluarga';
const FOLDER_NAME = 'Keuangan Keluarga';
const TX_SHEET = 'Transaksi';
const BUDGET_SHEET = 'Anggaran';
const TX_HEADERS = ['ID', 'Tanggal', 'Tipe', 'Kategori', 'Jumlah', 'Catatan', 'Dibuat', 'Diubah'];
const BACKUP_KEEP = 30;

/* ---------------------------------------------------------- */
/*  Web App                                                    */
/* ---------------------------------------------------------- */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(APP_NAME)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .addMetaTag('apple-mobile-web-app-capable', 'yes');
}

/**
 * Jalankan SEKALI dari editor Apps Script (pilih fungsi "setup" lalu ▶ Run).
 * Membuat folder + spreadsheet di Drive dan memasang backup otomatis harian.
 */
function setup() {
  const ss = getSpreadsheet_();
  installBackupTrigger_();
  backupNow_();
  Logger.log('✅ Siap! Data tersimpan di: ' + ss.getUrl());
  Logger.log('📁 Folder Drive: ' + getFolder_().getUrl());
}

/* ---------------------------------------------------------- */
/*  API yang dipanggil dari aplikasi (google.script.run)       */
/* ---------------------------------------------------------- */

function getData(pin) {
  checkPin_(pin);
  const ss = getSpreadsheet_();
  const sh = txSheet_();
  const last = sh.getLastRow();
  const rows = last > 1 ? sh.getRange(2, 1, last - 1, TX_HEADERS.length).getValues() : [];
  const transactions = rows.filter(function (r) { return r[0]; }).map(rowToTx_);

  const budgets = {};
  const b = budgetSheet_();
  const bl = b.getLastRow();
  if (bl > 1) {
    b.getRange(2, 1, bl - 1, 2).getValues().forEach(function (r) {
      if (r[0] && Number(r[1]) > 0) budgets[String(r[0])] = Number(r[1]);
    });
  }

  const props = PropertiesService.getScriptProperties();
  return {
    transactions: transactions,
    budgets: budgets,
    spreadsheetUrl: ss.getUrl(),
    folderUrl: getFolder_().getUrl(),
    lastBackup: props.getProperty('LAST_BACKUP') || ''
  };
}

function saveTransaction(pin, tx) {
  checkPin_(pin);
  const t = sanitizeTx_(tx);
  return withLock_(function () {
    const sh = txSheet_();
    const now = new Date().toISOString();
    const row = findRow_(sh, t.id);
    let created = now;
    let target;
    if (row) {
      created = String(sh.getRange(row, 7).getValue() || now);
      target = row;
    } else {
      target = sh.getLastRow() + 1;
    }
    const range = sh.getRange(target, 1, 1, TX_HEADERS.length);
    range.setNumberFormats([['@', '@', '@', '@', '#,##0', '@', '@', '@']]);
    range.setValues([[t.id, t.date, t.type === 'in' ? 'Pemasukan' : 'Pengeluaran',
      safeCell_(t.category), t.amount, safeCell_(t.note), created, now]]);
    t.createdAt = created;
    t.updatedAt = now;
    return t;
  });
}

function deleteTransaction(pin, id) {
  checkPin_(pin);
  return withLock_(function () {
    const sh = txSheet_();
    const row = findRow_(sh, String(id));
    if (row) sh.deleteRow(row);
    return true;
  });
}

function saveBudgets(pin, budgets) {
  checkPin_(pin);
  return withLock_(function () {
    const b = budgetSheet_();
    const last = b.getLastRow();
    if (last > 1) b.getRange(2, 1, last - 1, 2).clearContent();
    const rows = Object.keys(budgets || {})
      .filter(function (k) { return Number(budgets[k]) > 0; })
      .map(function (k) { return [safeCell_(String(k).slice(0, 60)), Math.round(Number(budgets[k]))]; });
    if (rows.length) {
      b.getRange(2, 1, rows.length, 2).setValues(rows);
      b.getRange(2, 2, rows.length, 1).setNumberFormat('#,##0');
    }
    return true;
  });
}

function backupNow(pin) {
  checkPin_(pin);
  return backupNow_();
}

function exportCsv(pin) {
  checkPin_(pin);
  const data = getData(pin);
  const lines = [['Tanggal', 'Tipe', 'Kategori', 'Jumlah', 'Catatan'].join(',')];
  data.transactions
    .sort(function (a, b) { return a.date < b.date ? -1 : 1; })
    .forEach(function (t) {
      lines.push([t.date, t.type === 'in' ? 'Pemasukan' : 'Pengeluaran', csv_(t.category), t.amount, csv_(t.note)].join(','));
    });
  const folder = subFolder_('Ekspor');
  const name = 'Keuangan ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH.mm') + '.csv';
  const file = folder.createFile(name, '﻿' + lines.join('\n'), MimeType.CSV);
  return file.getUrl();
}

/** Dipanggil otomatis setiap hari oleh trigger. */
function dailyBackup() {
  backupNow_();
}

/* ---------------------------------------------------------- */
/*  Internal                                                   */
/* ---------------------------------------------------------- */

function checkPin_(pin) {
  if (APP_PIN && String(pin || '') !== String(APP_PIN)) throw new Error('PIN_SALAH');
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function getFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_ID');
  if (id) {
    try {
      const f = DriveApp.getFolderById(id);
      if (!f.isTrashed()) return f;
    } catch (e) { /* folder hilang, buat ulang */ }
  }
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  const folder = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', folder.getId());
  return folder;
}

function subFolder_(name) {
  const parent = getFolder_();
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SPREADSHEET_ID');
  if (id) {
    try {
      if (!DriveApp.getFileById(id).isTrashed()) return SpreadsheetApp.openById(id);
    } catch (e) { /* file hilang, buat ulang */ }
  }
  const ss = SpreadsheetApp.create(APP_NAME + ' — Data');
  setupTxSheet_(ss.getSheets()[0].setName(TX_SHEET));
  setupBudgetSheet_(ss.insertSheet(BUDGET_SHEET));
  DriveApp.getFileById(ss.getId()).moveTo(getFolder_());
  props.setProperty('SPREADSHEET_ID', ss.getId());
  return ss;
}

function setupTxSheet_(sh) {
  sh.getRange(1, 1, 1, TX_HEADERS.length).setValues([TX_HEADERS])
    .setFontWeight('bold').setBackground('#f2f2f7');
  sh.setFrozenRows(1);
  sh.getRange('A:D').setNumberFormat('@');
  sh.getRange('E:E').setNumberFormat('#,##0');
  sh.getRange('F:H').setNumberFormat('@');
  sh.setColumnWidth(1, 120);
  sh.setColumnWidth(6, 260);
  return sh;
}

function setupBudgetSheet_(sh) {
  sh.getRange(1, 1, 1, 2).setValues([['Kategori', 'Anggaran Bulanan']])
    .setFontWeight('bold').setBackground('#f2f2f7');
  sh.setFrozenRows(1);
  return sh;
}

function txSheet_() {
  const ss = getSpreadsheet_();
  return ss.getSheetByName(TX_SHEET) || setupTxSheet_(ss.insertSheet(TX_SHEET));
}

function budgetSheet_() {
  const ss = getSpreadsheet_();
  return ss.getSheetByName(BUDGET_SHEET) || setupBudgetSheet_(ss.insertSheet(BUDGET_SHEET));
}

function findRow_(sh, id) {
  if (sh.getLastRow() < 2) return 0;
  const cell = sh.getRange(2, 1, sh.getLastRow() - 1, 1)
    .createTextFinder(id).matchEntireCell(true).findNext();
  return cell ? cell.getRow() : 0;
}

function toDateStr_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v || '').slice(0, 10);
}

function rowToTx_(r) {
  return {
    id: String(r[0]),
    date: toDateStr_(r[1]),
    type: String(r[2]) === 'Pemasukan' ? 'in' : 'out',
    category: String(r[3] || 'Lainnya'),
    amount: Number(r[4]) || 0,
    note: String(r[5] || ''),
    createdAt: r[6] instanceof Date ? r[6].toISOString() : String(r[6] || ''),
    updatedAt: r[7] instanceof Date ? r[7].toISOString() : String(r[7] || '')
  };
}

function sanitizeTx_(tx) {
  tx = tx || {};
  const id = String(tx.id || '');
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw new Error('ID transaksi tidak valid');
  const date = String(tx.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Tanggal tidak valid');
  const amount = Math.round(Number(tx.amount));
  if (!(amount > 0) || amount > 1e13) throw new Error('Jumlah tidak valid');
  return {
    id: id,
    date: date,
    type: tx.type === 'in' ? 'in' : 'out',
    category: String(tx.category || 'Lainnya').slice(0, 60),
    amount: amount,
    note: String(tx.note || '').slice(0, 300)
  };
}

/** Cegah teks diawali =,+,-,@ dibaca sebagai rumus oleh Sheets. */
function safeCell_(s) {
  s = String(s || '');
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function csv_(s) {
  s = String(s || '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function backupNow_() {
  const ss = getSpreadsheet_();
  const sh = txSheet_();
  const last = sh.getLastRow();
  const rows = last > 1 ? sh.getRange(2, 1, last - 1, TX_HEADERS.length).getValues() : [];
  const b = budgetSheet_();
  const bl = b.getLastRow();
  const payload = {
    app: APP_NAME,
    exportedAt: new Date().toISOString(),
    spreadsheetId: ss.getId(),
    transactions: rows.filter(function (r) { return r[0]; }).map(rowToTx_),
    budgets: bl > 1 ? b.getRange(2, 1, bl - 1, 2).getValues() : []
  };
  const folder = subFolder_('Backup');
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const name = 'backup-' + stamp + '.json';
  const existing = folder.getFilesByName(name);
  while (existing.hasNext()) existing.next().setTrashed(true);
  folder.createFile(name, JSON.stringify(payload), MimeType.PLAIN_TEXT);

  // Simpan hanya BACKUP_KEEP backup terbaru
  const files = [];
  const it = folder.getFiles();
  while (it.hasNext()) files.push(it.next());
  files.sort(function (a, c) { return c.getDateCreated() - a.getDateCreated(); });
  files.slice(BACKUP_KEEP).forEach(function (f) { f.setTrashed(true); });

  const when = new Date().toISOString();
  PropertiesService.getScriptProperties().setProperty('LAST_BACKUP', when);
  return when;
}

function installBackupTrigger_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'dailyBackup') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dailyBackup').timeBased().everyDays(1).atHour(23).create();
}

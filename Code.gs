/** Training Lab — Google Sheets backend. Bind this script to the shared spreadsheet. */
const TL_SHEET_USERS = 'users';
const TL_SHEET_BACKUPS = 'backups';
const TL_CHUNK_SIZE = 40000; // safely below the Google Sheets 50,000-character cell limit
const TL_BACKUP_DAYS = 30;

function setupTrainingLab() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Открой Apps Script из нужной Google-таблицы: Расширения → Apps Script.');
  PropertiesService.getScriptProperties().setProperty('TRAINING_LAB_SHEET_ID', ss.getId());
  ensureSheet_(ss, TL_SHEET_USERS, ['username', 'created', 'updated', 'revision', 'part', 'totalParts', 'dataChunk']);
  ensureSheet_(ss, TL_SHEET_BACKUPS, ['username', 'backupAt', 'revision', 'part', 'totalParts', 'dataChunk']);
  const exists = ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'dailyTrainingLabBackup');
  if (!exists) ScriptApp.newTrigger('dailyTrainingLabBackup').timeBased().everyDays(1).atHour(3).create();
  return 'Готово. Созданы листы users и backups, включена ежедневная резервная копия.';
}

function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) sh.appendRow(headers);
  else {
    const current = sh.getRange(1, 1, 1, headers.length).getValues()[0];
    if (current.join('|') !== headers.join('|')) sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  sh.setFrozenRows(1);
  return sh;
}

function spreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('TRAINING_LAB_SHEET_ID');
  if (!id) throw new Error('Сначала выполни setupTrainingLab().');
  return SpreadsheetApp.openById(id);
}

function jsonp_(payload, callback) {
  const json = JSON.stringify(payload);
  if (callback && /^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function normalizeUsername_(value) {
  const name = String(value || '').trim().toLowerCase();
  if (!/^[\p{L}\p{N}_.-]{2,24}$/u.test(name)) throw new Error('Некорректный никнейм.');
  return name;
}

function findUserRows_(sh, username) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  const values = sh.getRange(2, 1, last - 1, 7).getValues();
  const found = [];
  values.forEach((r, i) => { if (String(r[0]).toLowerCase() === username) found.push({ row: i + 2, values: r }); });
  return found;
}

function profile_(username) {
  const sh = spreadsheet_().getSheetByName(TL_SHEET_USERS);
  const rows = findUserRows_(sh, username);
  if (!rows.length) return null;
  rows.sort((a, b) => Number(a.values[4]) - Number(b.values[4]));
  const first = rows[0].values;
  const json = rows.map(x => String(x.values[6] || '')).join('');
  return {
    username: String(first[0]), created: first[1], updated: first[2],
    revision: String(first[3]), lastRequestId: String(first[3]),
    data: json ? JSON.parse(json) : {}
  };
}

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.action !== 'profile') return jsonp_({ ok: false, error: 'unknown_action' }, p.callback);
    const username = normalizeUsername_(p.username);
    return jsonp_({ ok: true, profile: profile_(username) }, p.callback);
  } catch (err) {
    return jsonp_({ ok: false, error: String(err.message || err) }, e && e.parameter && e.parameter.callback);
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const username = normalizeUsername_(body.username);
    const requestId = String(body.requestId || Utilities.getUuid());
    const sh = spreadsheet_().getSheetByName(TL_SHEET_USERS);
    const existing = findUserRows_(sh, username);
    if (body.action === 'register') {
      if (existing.length) return text_({ ok: false, error: 'taken' });
      writeUser_(sh, username, new Date().toISOString(), body.data || {}, requestId, []);
      return text_({ ok: true, revision: requestId });
    }
    if (body.action === 'save') {
      if (!existing.length) return text_({ ok: false, error: 'not_found' });
      const created = existing[0].values[1] || new Date().toISOString();
      writeUser_(sh, username, created, body.data || {}, requestId, existing);
      return text_({ ok: true, revision: requestId });
    }
    return text_({ ok: false, error: 'unknown_action' });
  } catch (err) {
    return text_({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function text_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function writeUser_(sh, username, created, data, revision, oldRows) {
  const json = JSON.stringify(data || {});
  const chunks = [];
  for (let i = 0; i < json.length; i += TL_CHUNK_SIZE) chunks.push(json.slice(i, i + TL_CHUNK_SIZE));
  if (!chunks.length) chunks.push('{}');
  // Replace old rows bottom-up so row indices remain valid.
  oldRows.slice().sort((a, b) => b.row - a.row).forEach(x => sh.deleteRow(x.row));
  const now = new Date().toISOString();
  const rows = chunks.map((chunk, i) => [username, created, now, revision, i + 1, chunks.length, chunk]);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, 7).setValues(rows);
}

function dailyTrainingLabBackup() {
  const ss = spreadsheet_();
  const users = ss.getSheetByName(TL_SHEET_USERS);
  const backups = ss.getSheetByName(TL_SHEET_BACKUPS);
  const last = users.getLastRow();
  if (last < 2) return;
  const values = users.getRange(2, 1, last - 1, 7).getValues();
  const groups = {};
  values.forEach(r => { const n = String(r[0]).toLowerCase(); (groups[n] ||= []).push(r); });
  const stamp = new Date();
  const out = [];
  Object.keys(groups).forEach(n => {
    const rows = groups[n].sort((a, b) => Number(a[4]) - Number(b[4]));
    const revision = String(rows[0][3]);
    const json = rows.map(r => String(r[6] || '')).join('');
    const chunks = [];
    for (let i = 0; i < json.length; i += TL_CHUNK_SIZE) chunks.push(json.slice(i, i + TL_CHUNK_SIZE));
    if (!chunks.length) chunks.push('{}');
    chunks.forEach((chunk, i) => out.push([n, stamp, revision, i + 1, chunks.length, chunk]));
  });
  if (out.length) backups.getRange(backups.getLastRow() + 1, 1, out.length, 6).setValues(out);
  // Keep the most recent 30 days of snapshots.
  const cutoff = new Date(Date.now() - TL_BACKUP_DAYS * 86400000);
  const bLast = backups.getLastRow();
  if (bLast > 1) {
    const dates = backups.getRange(2, 2, bLast - 1, 1).getValues();
    for (let i = dates.length - 1; i >= 0; i--) if (dates[i][0] && new Date(dates[i][0]) < cutoff) backups.deleteRow(i + 2);
  }
}

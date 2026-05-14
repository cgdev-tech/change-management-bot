// ── Entry point ───────────────────────────────────────────────────────────────

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Change Management Bot')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Called by HtmlService templates to inline other HTML files. */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ── Client-callable functions ─────────────────────────────────────────────────

/**
 * Generates a single change management document and returns its Drive URL.
 * Called once per selected output type so each can show progress independently.
 */
function generateDocument(type, context) {
  try {
    const prompt = getPrompt(type);
    const content = callGemini(prompt, context);
    const url = buildGoogleDoc(type, content);
    return { success: true, url: url };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Reads all readable files from a Drive folder and returns combined text.
 * Supports Google Docs, Google Sheets, DOCX, PDF, XLSX, CSV, TXT.
 */
function readDriveFolder(folderUrl) {
  try {
    const folderId = extractDriveId(folderUrl);
    const folder = DriveApp.getFolderById(folderId);
    const text = extractFolderText(folder);
    if (!text.trim()) return { success: false, error: 'No readable text found in folder.' };
    return { success: true, text: text, name: folder.getName() };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/**
 * Reads a single Drive file and returns its text content.
 */
function readDriveFile(fileUrl) {
  try {
    const fileId = extractDriveId(fileUrl);
    const file = DriveApp.getFileById(fileId);
    const text = extractFileText(file);
    return { success: true, text: text, name: file.getName() };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

/** Returns whether a Gemini API key has been saved. */
function getApiKeyStatus() {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  return { configured: !!(key && key.length > 10) };
}

/** Saves the Gemini API key to Script Properties. */
function saveApiKey(key) {
  if (!key || key.trim().length < 10) {
    throw new Error('API key looks too short — please check and try again.');
  }
  PropertiesService.getScriptProperties().setProperty('GEMINI_API_KEY', key.trim());
  return { success: true };
}

// ── Drive helpers ─────────────────────────────────────────────────────────────

function extractDriveId(url) {
  if (!url) throw new Error('No URL provided.');
  const patterns = [
    /\/folders\/([a-zA-Z0-9_-]{20,})/,
    /\/d\/([a-zA-Z0-9_-]{20,})/,
    /[?&]id=([a-zA-Z0-9_-]{20,})/,
    /^([a-zA-Z0-9_-]{20,})$/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  throw new Error('Could not find a Drive ID in that URL. Try sharing the link directly from Drive.');
}

function extractFolderText(folder) {
  const parts = [];
  const files = folder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    try {
      const text = extractFileText(file);
      if (text && text.trim()) {
        parts.push('[File: ' + file.getName() + ']\n' + text);
      }
    } catch (e) {
      parts.push('[File: ' + file.getName() + ' — could not read: ' + e.message + ']');
    }
  }
  return parts.join('\n\n' + '='.repeat(60) + '\n\n');
}

function extractFileText(file) {
  const mime = file.getMimeType();

  // Native Google formats — read directly
  if (mime === MimeType.GOOGLE_DOCS) {
    return DocumentApp.openById(file.getId()).getBody().getText();
  }
  if (mime === MimeType.GOOGLE_SHEETS) {
    return sheetToText(SpreadsheetApp.openById(file.getId()));
  }

  // Plain text / CSV
  if (mime === 'text/plain' || mime === 'text/csv') {
    return file.getBlob().getDataAsString('UTF-8');
  }

  // Office / PDF — convert to Google format via Drive API, read, then trash
  const convertMimes = {
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': MimeType.GOOGLE_DOCS,
    'application/msword': MimeType.GOOGLE_DOCS,
    'application/pdf': MimeType.GOOGLE_DOCS,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': MimeType.GOOGLE_SHEETS,
    'application/vnd.ms-excel': MimeType.GOOGLE_SHEETS,
  };

  if (convertMimes[mime]) {
    const converted = Drive.Files.copy(
      { title: '_tmp_' + file.getName(), mimeType: convertMimes[mime] },
      file.getId(),
      { convert: true }
    );
    try {
      if (convertMimes[mime] === MimeType.GOOGLE_DOCS) {
        return DocumentApp.openById(converted.id).getBody().getText();
      } else {
        return sheetToText(SpreadsheetApp.openById(converted.id));
      }
    } finally {
      DriveApp.getFileById(converted.id).setTrashed(true);
    }
  }

  return '';
}

function sheetToText(ss) {
  const parts = [];
  ss.getSheets().forEach(function(sheet) {
    const data = sheet.getDataRange().getValues();
    if (!data.length) return;
    const rows = data.map(function(row) { return row.join(' | '); });
    parts.push('[Sheet: ' + sheet.getName() + ']\n' + rows.join('\n'));
  });
  return parts.join('\n\n');
}

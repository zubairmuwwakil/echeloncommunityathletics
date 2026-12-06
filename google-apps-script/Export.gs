// Add this to the same Apps Script project as Code.gs, owned by
// zubair@echeloncommunity.ca. Store RESEND_API_KEY (Echelon's own Resend
// account) in Project Settings > Script properties, then add a monthly time
// trigger for exportAudience. The CSV is Echelon's copy of its audience, and
// the migration file for any future email provider.
const EXPORT_FOLDER_NAME = 'Email audience exports';
const RESEND_CONTACTS_URL = 'https://api.resend.com/contacts';
const PAGE_SIZE = 100; // Resend's maximum for "limit"
const MAX_ATTEMPTS = 5;
const REQUEST_GAP_MS = 150; // Resend allows 10 requests/second per team
const EXPORT_COLUMNS = [
  'email', 'first_name', 'unsubscribed', 'created_at',
  'consent_text', 'consent_source', 'consent_at', 'program', 'town',
];

function csvField_(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return '"' + text.replace(/"/g, '""') + '"';
}

// Consent fields are custom contact properties. "Get contact" returns them as
// properties: { name: { value, type } }; blank when absent.
function contactValue_(contact, column) {
  if (contact[column] !== undefined) return contact[column];
  const properties = contact.properties;
  if (properties && typeof properties === 'object') {
    const property = properties[column];
    if (property && typeof property === 'object' && 'value' in property) return property.value;
    if (property !== undefined) return property;
  }
  return '';
}

function getJson_(key, url) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const response = UrlFetchApp.fetch(url, {
      method: 'get',
      headers: { Authorization: 'Bearer ' + key },
      muteHttpExceptions: true,
    });
    const status = response.getResponseCode();
    if (status === 200) return JSON.parse(response.getContentText());
    if ((status === 429 || status >= 500) && attempt < MAX_ATTEMPTS) {
      Utilities.sleep(1000 * attempt);
      continue;
    }
    // Status only: never put the key or contact data in the error.
    throw new Error('Resend request failed with HTTP ' + status);
  }
}

function fetchPage_(key, after) {
  let url = RESEND_CONTACTS_URL + '?limit=' + PAGE_SIZE;
  if (after) url += '&after=' + encodeURIComponent(after);
  return getJson_(key, url);
}

// The list endpoint omits custom properties; only "Get contact" returns them.
function fetchContact_(key, id) {
  return getJson_(key, RESEND_CONTACTS_URL + '/' + encodeURIComponent(id));
}

function fetchAllContacts_(key) {
  const contacts = [];
  let after = null;
  while (true) {
    const page = fetchPage_(key, after);
    const batch = page && Array.isArray(page.data) ? page.data : [];
    for (let i = 0; i < batch.length; i++) {
      Utilities.sleep(REQUEST_GAP_MS);
      contacts.push(fetchContact_(key, batch[i].id));
    }
    if (!page || !page.has_more || batch.length === 0) break;
    after = batch[batch.length - 1].id;
    Utilities.sleep(REQUEST_GAP_MS);
  }
  return contacts;
}

function exportFolder_() {
  const folders = DriveApp.getFoldersByName(EXPORT_FOLDER_NAME);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(EXPORT_FOLDER_NAME);
}

function exportAudience() {
  const key = PropertiesService.getScriptProperties().getProperty('RESEND_API_KEY');
  if (!key) throw new Error('Set RESEND_API_KEY in Script properties.');

  const contacts = fetchAllContacts_(key);
  const lines = [EXPORT_COLUMNS.map(csvField_).join(',')];
  for (let i = 0; i < contacts.length; i++) {
    const contact = contacts[i];
    lines.push(EXPORT_COLUMNS.map(function (column) {
      return csvField_(contactValue_(contact, column));
    }).join(','));
  }

  const date = Utilities.formatDate(new Date(), 'Etc/UTC', 'yyyy-MM-dd');
  const name = 'echelon-audience-' + date + '.csv';
  const folder = exportFolder_();
  // Re-running on the same day replaces that day's file instead of duplicating it.
  const existing = folder.getFilesByName(name);
  while (existing.hasNext()) existing.next().setTrashed(true);
  folder.createFile(name, lines.join('\r\n') + '\r\n', MimeType.CSV);
}

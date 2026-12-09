import { google } from 'googleapis';

const SHEET_ID = '1ekqS81gko96DVkrFsBkg2-bQiF3oAcHkXd02oHJQ1R4';

export function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_CLIENT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return google.sheets({ version: 'v4', auth });
}

export async function readSheet(sheetName: string) {
  const sheets = getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: `${sheetName}!A:Z`,
  });
  const rows = res.data.values || [];
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.toLowerCase().trim());
  return rows.slice(1).map((row, idx) => {
    const obj: Record<string, any> = { _rowIndex: idx + 2 };
    headers.forEach((h, i) => {
      let val = row[i] ?? '';
      if (h === 'password') {
        val = String(val).replace(/^'/, '').replace(/\.0$/, '').trim();
      }
      obj[h] = val;
    });
    return obj;
  });
}

export async function appendRow(sheetName: string, values: any[]) {
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: `${sheetName}!A:Z`,
    valueInputOption: 'RAW',
    requestBody: { values: [values] },
  });
}

export async function overwriteSheet(sheetName: string, headers: string[], rows: any[][]) {
  const sheets = getSheetsClient();
  await sheets.spreadsheets.values.clear({
    spreadsheetId: SHEET_ID,
    range: `${sheetName}!A:Z`,
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `${sheetName}!A1`,
    valueInputOption: 'RAW',
    requestBody: { values: [headers, ...rows] },
  });
}

import { google } from "googleapis";

const SHEET_ID = "1ekqS81gko96DVkrFsBkg2-bQiF3oAcHkXd02oHJQ1R4";

function formatPrivateKey(raw?: string): string {
  if (!raw) return "";
  let key = raw.trim().replace(/^["']+|["']+$/g, "");
  key = key.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n");

  const begin = "-----BEGIN PRIVATE KEY-----";
  const end = "-----END PRIVATE KEY-----";

  if (key.includes(begin) && key.includes(end)) {
    const body = key
      .split(begin)[1]
      .split(end)[0]
      .replace(/\s+/g, "");
    const wrapped = body.match(/.{1,64}/g)?.join("\n") || body;
    return `${begin}\n${wrapped}\n${end}\n`;
  }
  return key;
}

export async function getSheetsClient() {
  const clientEmail = (process.env.GOOGLE_CLIENT_EMAIL || "").trim().replace(/^["']+|["']+$/g, "");
  const rawKey = process.env.GOOGLE_PRIVATE_KEY || "";
  const privateKey = formatPrivateKey(rawKey);

  if (!clientEmail || !privateKey.includes("BEGIN PRIVATE KEY")) {
    throw new Error(
      `키 형식 오류 (email길이:${clientEmail.length}, key길이:${rawKey.length}, 시작문자:${rawKey.trim().slice(0, 15)})`
    );
  }

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: clientEmail,
      private_key: privateKey,
    },
    scopes: [
      "https://www.googleapis.com/auth/spreadsheets",
      "https://www.googleapis.com/auth/drive",
    ],
  });

  return google.sheets({ version: "v4", auth });
}

type SheetRow = Record<string, string | number>;

// route.ts에서 호출하는 readSheet 함수 복원
export async function readSheet(sheetName: string): Promise<SheetRow[]> {
  const sheets = await getSheetsClient();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SHEET_ID,
    range: `${sheetName}!A:Z`,
  });

  const rows = res.data.values;
  if (!rows || rows.length <= 1) return [];

  const headers = rows[0].map((h) => String(h).toLowerCase().trim());
  return rows.slice(1).map((r, idx) => {
    const obj: SheetRow = { _rowIndex: idx + 2 };
    headers.forEach((h, i) => {
      let val = r[i] ?? "";
      if (h === "password") {
        val = String(val).replace(/'/g, "").trim().replace(/\.0$/, "");
      }
      obj[h] = val;
    });
    return obj;
  });
}

export async function getAllSheetData() {
  const [sheet1, comments, today_wod] = await Promise.all([
    readSheet("Sheet1"),
    readSheet("comments"),
    readSheet("today_wod"),
  ]);
  return { sheet1, comments, today_wod };
}

export async function appendRow(sheetName: string, values: (string | number)[]) {
  const sheets = await getSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: `${sheetName}!A1`,
    valueInputOption: "RAW",
    requestBody: { values: [values] },
  });
}

export async function overwriteSheet(sheetName: string, headers: string[], rows: (string | number)[][]) {
  const sheets = await getSheetsClient();
  await sheets.spreadsheets.values.clear({
    spreadsheetId: SHEET_ID,
    range: `${sheetName}!A:Z`,
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId: SHEET_ID,
    range: `${sheetName}!A1`,
    valueInputOption: "RAW",
    requestBody: { values: [headers, ...rows] },
  });
}
import { google } from "googleapis";

const SHEET_ID = "1ekqS81gko96DVkrFsBkg2-bQiF3oAcHkXd02oHJQ1R4";

function formatPrivateKey(raw?: string): string {
  if (!raw) return "";
  let key = raw.trim();
  // 앞뒤 큰따옴표/작은따옴표 제거
  key = key.replace(/^["']+|["']+$/g, "");
  // 이중 이스케이프(\\n) 및 일반 이스케이프(\n) 모두 실제 줄바꿈으로 변환
  key = key.replace(/\\\\n/g, "\n").replace(/\\n/g, "\n");
  // 헤더와 푸터 앞뒤 공백 정리
  key = key
    .replace(/-----BEGIN PRIVATE KEY-----\s*/g, "-----BEGIN PRIVATE KEY-----\n")
    .replace(/\s*-----END PRIVATE KEY-----/g, "\n-----END PRIVATE KEY-----\n");
  return key.trim();
}

export async function getSheetsClient() {
  const clientEmail = (process.env.GOOGLE_CLIENT_EMAIL || "").trim().replace(/^["']+|["']+$/g, "");
  const privateKey = formatPrivateKey(process.env.GOOGLE_PRIVATE_KEY);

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

export async function getAllSheetData() {
  const sheets = await getSheetsClient();
  const [s1, comm, wod] = await Promise.all([
    sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: "Sheet1!A:G" }),
    sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: "comments!A:C" }),
    sheets.spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: "today_wod!A:C" }),
  ]);

  const parseRows = (rows: any[][] | undefined, headers: string[]) => {
    if (!rows || rows.length <= 1) return [];
    return rows.slice(1).map((r, idx) => {
      const obj: any = { _rowIndex: idx + 2 };
      headers.forEach((h, i) => {
        let val = r[i] ?? "";
        if (h === "password") {
          val = String(val).replace(/'/g, "").trim().replace(/\.0$/, "");
        }
        obj[h] = val;
      });
      return obj;
    });
  };

  return {
    sheet1: parseRows(s1.data.values, ["name", "exercise", "weight", "date", "password", "gender", "memo"]),
    comments: parseRows(comm.data.values, ["name", "comment", "date"]),
    today_wod: parseRows(wod.data.values, ["date", "workout", "description"]),
  };
}

export async function appendRow(sheetName: string, values: any[]) {
  const sheets = await getSheetsClient();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SHEET_ID,
    range: `${sheetName}!A1`,
    valueInputOption: "RAW",
    requestBody: { values: [values] },
  });
}

export async function overwriteSheet(sheetName: string, headers: string[], rows: any[][]) {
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
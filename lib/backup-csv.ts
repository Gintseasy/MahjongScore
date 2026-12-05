// 備份 CSV 的格式：一位玩家一列，欄位為「日期,玩家,分數」。
// 匯出（app/api/export）與匯入（scripts/import-games.mjs）共用，所以不能有執行期的 import
import type { Session } from "./types";

export const BACKUP_HEADER = ["日期", "玩家", "分數"];

/** 含逗號、引號或換行的欄位要用引號包起來，裡面的引號寫成兩個 */
function csvField(value: string) {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/**
 * 防止 CSV 公式注入：開頭是 = + - @ 的名字，Excel 會當成公式執行，所以前面加上 '。
 * 開頭本來就是 ' 的名字也加，匯入時固定拿掉一個 '，才能還原成原本的名字。
 */
function escapeName(name: string) {
  return /^[=+\-@']/.test(name) ? `'${name}` : name;
}

export function unescapeName(cell: string) {
  const name = cell.trim();
  return name.startsWith("'") ? name.slice(1) : name;
}

/** 產生備份 CSV。開頭加 BOM，Excel 打開時中文才不會變成亂碼 */
export function toBackupCsv(sessions: Session[]) {
  const lines = [BACKUP_HEADER.join(",")];
  for (const s of sessions) {
    for (const p of s.players) lines.push([s.date, csvField(escapeName(p.name)), String(p.score)].join(","));
  }
  return "﻿" + lines.join("\r\n") + "\r\n";
}

/** 把 CSV 文字拆成一列一列的欄位，支援引號包住的欄位 */
export function parseCsv(text: string): string[][] {
  if (text.startsWith("﻿")) text = text.slice(1);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Excel 存檔時常把 2026-11-03 改成 2026/11/3，這裡統一換回 YYYY-MM-DD；認不得的格式原樣回傳，交給日期檢查拒絕 */
export function normalizeDate(cell: string) {
  const value = cell.trim();
  const m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(value);
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : value;
}

/** 只接受純整數文字（"12abc"、"12.5"、空白都不行），否則回傳 null */
export function parseScore(cell: string) {
  const value = cell.trim();
  return /^[+-]?\d+$/.test(value) ? Number(value) : null;
}

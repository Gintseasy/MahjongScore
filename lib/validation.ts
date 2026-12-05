// 對局資料的檢查規則。網站後端與 scripts/import-games.mjs 共用，
// 所以不能 import "server-only"，也不能有其他執行期的 import（Node 直接執行 .ts 時無法解析 @/ 路徑）
import type { PlayerScore } from "./types";

/** 每場對局的玩家人數上下限（前端表單與後端驗證共用） */
export const MIN_PLAYERS = 4;
export const MAX_PLAYERS = 8;

/** 每位玩家的分數上下限（前端表單與後端驗證共用） */
export const MIN_SCORE = -2000;
export const MAX_SCORE = 6000;

/** 資料不符合規則；訊息可直接顯示給使用者 */
export class ValidationError extends Error {}

export function validateDate(date: unknown): string {
  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [year, month, day] = date.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    // 2026-02-30 這類不存在的日期會被換算成別天，比對後就會不同
    if (d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day) return date;
  }
  throw new ValidationError("日期格式錯誤");
}

export function validateName(name: unknown): string {
  if (typeof name !== "string" || !name.trim() || name.trim().length > 20)
    throw new ValidationError("玩家名字須為 1 ~ 20 個字");
  return name.trim();
}

/** 只取出允許的欄位，多塞的內容不會寫進資料庫 */
export function validatePlayers(value: unknown): PlayerScore[] {
  if (!Array.isArray(value) || value.length < MIN_PLAYERS || value.length > MAX_PLAYERS)
    throw new ValidationError(`玩家人數須為 ${MIN_PLAYERS} ~ ${MAX_PLAYERS} 人`);
  const players = value.map((p: unknown) => {
    const { name, score } = (p ?? {}) as Record<string, unknown>;
    const validName = validateName(name);
    if (typeof score !== "number" || !Number.isInteger(score) || score < MIN_SCORE || score > MAX_SCORE)
      throw new ValidationError(`分數須為 ${MIN_SCORE} ~ ${MAX_SCORE} 的整數`);
    return { name: validName, score };
  });
  if (new Set(players.map((p) => p.name)).size !== players.length) throw new ValidationError("玩家名字不能重複");
  return players;
}

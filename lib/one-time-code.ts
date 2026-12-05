// 一次性代碼（邀請碼、重設碼）的共用設定。scripts/reset-code.mjs 也會直接載入，
// 所以不能 import "server-only"，也不能用 @/ 路徑；只能在伺服器端或腳本使用（node:crypto）
import { randomInt } from "node:crypto";

/** 代碼產生後的有效時間 */
export const CODE_TTL_MS = 10 * 60 * 1000;

/** 4 位數字，用加密等級的亂數產生（Math.random 的結果有機會被推算出來） */
export function randomDigits() {
  return String(randomInt(10000)).padStart(4, "0");
}

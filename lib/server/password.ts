// scripts/create-user.mjs 也會直接載入這個檔案，所以不能 import "server-only"
import bcrypt from "bcryptjs";

const ROUNDS = 12;

export const USERNAME_RULE = "帳號限 3 ~ 30 個英數字、底線或減號，且至少要有一個英文字母";

/** 至少一個英文字母：純 4 位數字的帳號保留給一次性代碼（邀請碼） */
export function isValidUsername(username: string) {
  return /^(?=.*[a-z])[a-z0-9_-]{3,30}$/.test(username);
}

/** bcrypt 只會處理前 72 bytes，所以密碼不能超過這個長度 */
export function isValidPassword(password: string) {
  return password.length >= 8 && Buffer.byteLength(password) <= 72;
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, ROUNDS);
}

let dummyHash: Promise<string> | undefined;

/** 帳號不存在（passwordHash 為 undefined）時也會比對一次，避免從回應時間猜出帳號是否存在 */
export async function verifyPassword(password: string, passwordHash: string | undefined) {
  const matches = await bcrypt.compare(password, passwordHash ?? (await (dummyHash ??= hashPassword("dummy"))));
  return matches && passwordHash !== undefined;
}

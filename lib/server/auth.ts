import "server-only";
import { randomUUID } from "node:crypto";
import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { User } from "@/lib/types";
import { loginAttempts, oneTimeCodes, users } from "./db";
import { hashPassword, verifyPassword } from "./password";

const SESSION_COOKIE = "session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;

/** 用一次性代碼登入後拿到的 cookie，只能用來註冊或重設密碼，不能查看任何資料 */
const CODE_COOKIE = "code-session";
const CODE_AUDIENCE = "one-time-code";
const CODE_SESSION_MS = 15 * 60 * 1000;

/** 全站的代碼登入共用一個失敗次數，避免換著代碼帳號猜。# 不可能出現在帳號裡，不會跟真實帳號衝突 */
const CODE_ATTEMPTS_KEY = "#codes";
const CODE_MAX_FAILURES = 20;
const CODE_LOCK_MS = 10 * 60 * 1000;

/** 一次性代碼的帳號是純 4 位數字；真實帳號一定含英文字母，不會混淆 */
function isCodeUsername(username: string) {
  return /^\d{4}$/.test(username);
}

function jwtKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("環境變數 JWT_SECRET 缺少或太短（至少 32 個字）");
  return new TextEncoder().encode(secret);
}

function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge: maxAgeSeconds,
    path: "/",
  };
}

/** 驗證簽章與有效期限；失敗回傳 null */
function verifyToken(token: string, audience?: string): Promise<JWTPayload | null> {
  return jwtVerify(token, jwtKey(), { algorithms: ["HS256"], audience }).then(
    ({ payload }) => payload,
    () => null,
  );
}

/** 目前登入者；JWT 只用來確認是誰，權限每次都從資料庫讀取，不採信前端傳來的資料 */
export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  await connection(); // 驗證有效期限會讀取現在時間，必須等到實際請求才執行
  const payload = await verifyToken(token);
  // 帶有 aud 的是其他用途的憑證（例如註冊用），不能拿來登入
  if (!payload?.sub || payload.aud !== undefined || payload.iat === undefined) return null;
  const user = await (await users()).findOne({ username: payload.sub });
  if (!user) return null;
  // 修改或重設密碼之後，在那之前發出的登入憑證全部失效（JWT 只記到秒，所以比較秒數）
  if (user.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) return null;
  return { username: user.username, role: user.role };
}

async function startSession(username: string) {
  const token = await new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(username)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(jwtKey());
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(SESSION_SECONDS));
}

/** 先計次再驗證，同時送出大量請求也無法繞過次數限制；回傳這段期間內的次數 */
async function countAttempt(key: string, windowMs: number) {
  const now = new Date();
  const stillCounting = { $gt: ["$expiresAt", now] };
  const attempt = await (await loginAttempts()).findOneAndUpdate(
    { _id: key },
    [
      {
        $set: {
          count: { $cond: [stillCounting, { $add: ["$count", 1] }, 1] },
          expiresAt: { $cond: [stillCounting, "$expiresAt", new Date(now.getTime() + windowMs)] },
        },
      },
    ],
    { upsert: true, returnDocument: "after" },
  );
  return attempt?.count ?? 1;
}

export type LoginResult = "ok" | "invalid" | "locked" | "codeLocked";

export async function login(username: string, password: string): Promise<LoginResult> {
  const name = username.trim().toLowerCase();
  if (isCodeUsername(name)) return loginWithCode(name, password.trim());

  if ((await countAttempt(name, LOCK_MS)) > MAX_FAILURES) return "locked";
  const user = await (await users()).findOne({ username: name });
  if (!(await verifyPassword(password, user?.passwordHash)) || !user) return "invalid";

  await (await loginAttempts()).deleteOne({ _id: name });
  await startSession(user.username);
  return "ok";
}

/** 用一次性代碼登入：把代碼標記為「使用中」，發一個只能用來註冊或重設密碼的 cookie */
async function loginWithCode(code: string, password: string): Promise<LoginResult> {
  if ((await countAttempt(CODE_ATTEMPTS_KEY, CODE_LOCK_MS)) > CODE_MAX_FAILURES) return "codeLocked";

  const now = new Date();
  const claimId = randomUUID();
  // 條件與更新在同一個操作完成：兩個人同時用同一組代碼，只有一個會成功
  const claimed = await (await oneTimeCodes()).findOneAndUpdate(
    { _id: code, password, status: "pending", expiresAt: { $gt: now } },
    { $set: { status: "claimed", claimId, expiresAt: new Date(now.getTime() + CODE_SESSION_MS) } },
  );
  if (!claimed) return "invalid";
  // 成功的這次不算失敗
  await (await loginAttempts()).updateOne({ _id: CODE_ATTEMPTS_KEY }, { $inc: { count: -1 } });

  const token = await new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(CODE_AUDIENCE)
    .setSubject(code)
    .setJti(claimId)
    .setIssuedAt()
    .setExpirationTime(`${CODE_SESSION_MS / 1000}s`)
    .sign(jwtKey());
  (await cookies()).set(CODE_COOKIE, token, cookieOptions(CODE_SESSION_MS / 1000));
  return "ok";
}

/** 使用中的代碼條件：代碼與 claimId 都要相符，代碼被作廢或過期就失效 */
async function codeSessionFilter(purpose?: "register" | "reset") {
  const token = (await cookies()).get(CODE_COOKIE)?.value;
  if (!token) return null;
  await connection();
  const payload = await verifyToken(token, CODE_AUDIENCE);
  if (!payload?.sub || !payload.jti) return null;
  return {
    _id: payload.sub,
    claimId: payload.jti,
    status: "claimed" as const,
    expiresAt: { $gt: new Date() },
    ...(purpose && { purpose }),
  };
}

export type CodeSession = { purpose: "register" | "reset"; username: string | null; remainingMs: number };

/** 目前是否正在用一次性代碼註冊或重設密碼；回傳用途、要重設的帳號與剩餘時間 */
export async function getCodeSession(): Promise<CodeSession | null> {
  const filter = await codeSessionFilter();
  if (!filter) return null;
  const doc = await (await oneTimeCodes()).findOne(filter);
  return (
    doc && { purpose: doc.purpose, username: doc.targetUsername ?? null, remainingMs: doc.expiresAt.getTime() - Date.now() }
  );
}

export type RegisterResult = "ok" | "expired" | "taken";

/** 用使用中的邀請碼建立會員帳號，成功後直接登入 */
export async function registerMember(username: string, password: string): Promise<RegisterResult> {
  const filter = await codeSessionFilter("register");
  if (!filter) return "expired";
  const passwordHash = await hashPassword(password); // 先算好（約 0.2 秒），縮短代碼被取出到寫入帳號的時間

  const codes = await oneTimeCodes();
  // 取出並刪除代碼是同一個操作，同一組代碼只能註冊一次
  const code = await codes.findOneAndDelete(filter);
  if (!code) return "expired";

  const now = new Date();
  try {
    await (await users()).insertOne({ username, passwordHash, role: "member", createdAt: now, passwordChangedAt: now });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
    await codes.insertOne(code).catch(() => {}); // 帳號已被使用：把代碼放回去，讓對方換個帳號再試
    return "taken";
  }

  (await cookies()).delete(CODE_COOKIE);
  await startSession(username);
  return "ok";
}

/** 更新密碼並記錄時間，這個帳號在此之前的登入全部失效；同時解除登入鎖定 */
async function setPassword(username: string, passwordHash: string) {
  await (await users()).updateOne({ username }, { $set: { passwordHash, passwordChangedAt: new Date() } });
  await (await loginAttempts()).deleteOne({ _id: username });
}

/** 用使用中的重設碼設定新密碼，成功後直接登入 */
export async function resetPassword(password: string): Promise<"ok" | "expired"> {
  const filter = await codeSessionFilter("reset");
  if (!filter) return "expired";
  const passwordHash = await hashPassword(password);

  const code = await (await oneTimeCodes()).findOneAndDelete(filter);
  if (!code?.targetUsername) return "expired";
  const user = await (await users()).findOne({ username: code.targetUsername });
  // 使用時再檢查一次：網頁產生的重設碼，即使對方在這 10 分鐘內被升級成管理員，也不能用
  if (!user || (user.role === "admin" && !code.allowAdmin)) return "expired";

  await setPassword(user.username, passwordHash);
  (await cookies()).delete(CODE_COOKIE);
  await startSession(user.username);
  return "ok";
}

/** 登入中的使用者修改密碼：要先輸入目前的密碼。其他裝置的登入失效，這台裝置換發新的登入 */
export async function changePassword(username: string, currentPassword: string, newPassword: string) {
  // 與登入共用失敗次數，避免拿到別人的登入狀態後一直猜目前的密碼
  if ((await countAttempt(username, LOCK_MS)) > MAX_FAILURES) return "locked";
  const user = await (await users()).findOne({ username });
  if (!(await verifyPassword(currentPassword, user?.passwordHash)) || !user) return "invalid";

  await setPassword(username, await hashPassword(newPassword));
  await startSession(username);
  return "ok";
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(CODE_COOKIE);
}

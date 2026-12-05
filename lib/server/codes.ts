import "server-only";
import { CODE_TTL_MS, randomDigits } from "@/lib/one-time-code";
import type { Account, OneTimeCode } from "@/lib/types";
import { ApiError } from "./api";
import { loginAttempts, oneTimeCodes, users, type OneTimeCodeDoc } from "./db";

type NewCode = Pick<OneTimeCodeDoc, "purpose" | "targetUsername" | "allowAdmin" | "createdBy">;

/** 新增一組代碼；帳號剛好撞到其他有效代碼就重抽 */
async function insertCode(fields: NewCode) {
  const codes = await oneTimeCodes();
  for (let i = 0; i < 20; i++) {
    const now = new Date();
    const doc: OneTimeCodeDoc = {
      ...fields,
      _id: randomDigits(),
      password: randomDigits(),
      status: "pending",
      createdAt: now,
      expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    };
    try {
      await codes.insertOne(doc);
      return { code: doc._id, password: doc.password, remainingMs: CODE_TTL_MS };
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }
  }
  throw new ApiError(503, "目前有效的代碼太多，請稍後再試");
}

/** 產生邀請碼：用它登入後可以註冊成一般會員 */
export function createInvite(createdBy: string) {
  return insertCode({ purpose: "register", allowAdmin: false, createdBy });
}

/**
 * 產生重設碼：用它登入後可以重設這個帳號的密碼。
 * 網頁上只能替一般會員產生；管理員帳號只能用 npm run reset-code，
 * 避免一個管理員帳號被盜時，攻擊者連另一個管理員帳號也搶走
 */
export async function createResetCode(username: string, createdBy: string) {
  const user = await (await users()).findOne({ username });
  if (!user) throw new ApiError(404, "找不到這個帳號");
  if (user.role !== "member") throw new ApiError(403, "管理員帳號的密碼只能用指令重設");
  // 同一個帳號只保留最新的一組重設碼
  await (await oneTimeCodes()).deleteMany({ purpose: "reset", targetUsername: username });
  return insertCode({ purpose: "reset", targetUsername: username, allowAdmin: false, createdBy });
}

/** 目前有效的代碼（新的在前） */
export async function listCodes(): Promise<OneTimeCode[]> {
  const now = Date.now();
  const docs = await (await oneTimeCodes())
    .find({ expiresAt: { $gt: new Date(now) } })
    .sort({ createdAt: -1 })
    .toArray();
  return docs.map((d) => ({
    code: d._id,
    password: d.status === "pending" ? d.password : null,
    purpose: d.purpose,
    targetUsername: d.targetUsername ?? null,
    status: d.status,
    remainingMs: d.expiresAt.getTime() - now,
  }));
}

/** 作廢代碼；正在用這組代碼填表的人也會立刻失效 */
export async function revokeCode(code: string) {
  const { deletedCount } = await (await oneTimeCodes()).deleteOne({ _id: code });
  if (deletedCount === 0) throw new ApiError(404, "找不到這組代碼，可能已經過期或使用過了");
}

/**
 * 刪除一般會員帳號；管理員帳號不能刪除（要先用 npm run set-role 改回 member）。
 * 對方的登入會立刻失效（每次請求都會從資料庫確認帳號）；對局紀錄不受影響
 */
export async function deleteAccount(username: string) {
  // 「是會員」寫在刪除條件裡：就算對方剛好同時被升級成管理員，也不會被刪掉
  const { deletedCount } = await (await users()).deleteOne({ username, role: "member" });
  if (deletedCount === 0) {
    const exists = await (await users()).findOne({ username }, { projection: { _id: 1 } });
    throw exists ? new ApiError(403, "管理員帳號不能刪除") : new ApiError(404, "找不到這個帳號");
  }
  await (await oneTimeCodes()).deleteMany({ purpose: "reset", targetUsername: username });
  await (await loginAttempts()).deleteOne({ _id: username });
}

/** 所有帳號（管理員在前），不含密碼 */
export async function listAccounts(): Promise<Account[]> {
  const docs = await (await users())
    .find({}, { projection: { _id: 0, username: 1, role: 1, createdAt: 1 } })
    .toArray();
  return docs
    .map((u) => ({ username: u.username, role: u.role, createdAt: u.createdAt?.toISOString() ?? null }))
    .sort((a, b) => (a.role === b.role ? a.username.localeCompare(b.username) : a.role === "admin" ? -1 : 1));
}

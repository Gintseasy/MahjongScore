import "server-only";
import { MongoClient, type Db } from "mongodb";
import type { PlayerScore, Role } from "@/lib/types";


type UserDoc = {
  username: string;
  passwordHash: string;
  role: Role;
  createdAt?: Date;
  /** 在這之前發出的登入憑證一律無效；舊帳號沒有這個欄位 */
  passwordChangedAt?: Date;
};
type LoginAttemptDoc = { _id: string; count: number; expiresAt: Date };
/**
 * 一次性代碼。_id 是 4 位數的代碼帳號。
 * purpose：register 邀請碼（註冊新會員）；reset 重設碼（重設 targetUsername 的密碼）
 * status：pending 還沒使用；claimed 已用來登入、正在填表，claimId 會寫進 cookie，確保只能完成一次
 */
export type OneTimeCodeDoc = {
  _id: string;
  password: string;
  purpose: "register" | "reset";
  /** 重設碼要重設的帳號 */
  targetUsername?: string;
  /** 能否重設管理員的密碼：只有指令腳本產生的重設碼可以，網頁產生的一律不行 */
  allowAdmin?: boolean;
  status: "pending" | "claimed";
  claimId?: string;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
};
/** _id 是日期 YYYY-MM-DD，一天一筆 */
type GameDoc = { _id: string; players: PlayerScore[] };

// 開發模式熱更新時沿用同一條連線
const globalForDb = globalThis as unknown as { mahjongDb?: Promise<Db> };

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("缺少環境變數 MONGODB_URI");
  // 開發用與正式用分開：.env.local 設 mahjongscore_dev，Vercel 設 mahjongscore_prod。
  // 刻意不給預設值，忘記設定時直接報錯，避免不小心寫進錯的資料庫
  const DB_NAME = process.env.MONGODB_DB;
  if (!DB_NAME) throw new Error("缺少環境變數 MONGODB_DB（資料庫名稱）");
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  const db = client.db(DB_NAME);
  await Promise.all([
    db.collection("users").createIndex({ username: 1 }, { unique: true }),
    // 過期的登入失敗紀錄由 MongoDB 自動清除
    db.collection("loginAttempts").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    // 過期的一次性代碼由 MongoDB 自動清除（約每分鐘清一次，所以查詢時仍要檢查 expiresAt）
    db.collection("oneTimeCodes").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
  return db;
}

function getDb() {
  globalForDb.mahjongDb ??= connect().catch((error) => {
    globalForDb.mahjongDb = undefined; // 連線失敗時，下次請求重試
    throw error;
  });
  return globalForDb.mahjongDb;
}

export const users = async () => (await getDb()).collection<UserDoc>("users");
export const loginAttempts = async () => (await getDb()).collection<LoginAttemptDoc>("loginAttempts");
export const games = async () => (await getDb()).collection<GameDoc>("games");
export const oneTimeCodes = async () => (await getDb()).collection<OneTimeCodeDoc>("oneTimeCodes");

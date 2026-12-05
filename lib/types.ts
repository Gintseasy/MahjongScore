export type PlayerScore = {
  name: string;
  /** 分數範圍：MIN_SCORE ~ MAX_SCORE（見 lib/validation.ts） */
  score: number;
};

export type Session = {
  /** 日期，格式 YYYY-MM-DD */
  date: string;
  /** MIN_PLAYERS ~ MAX_PLAYERS 名玩家（見 lib/validation.ts） */
  players: PlayerScore[];
};

/** admin：可新增、修改、刪除；member：只能查看 */
export type Role = "admin" | "member";

export type User = { username: string; role: Role };

/** 管理員看到的一次性代碼；password 只在還沒使用時提供 */
export type OneTimeCode = {
  code: string;
  password: string | null;
  /** register：邀請碼；reset：重設碼 */
  purpose: "register" | "reset";
  /** 重設碼要重設的帳號 */
  targetUsername: string | null;
  status: "pending" | "claimed";
  /** 剩餘有效時間（毫秒），用伺服器時間計算，避免兩邊時鐘不同 */
  remainingMs: number;
};

/** 管理員看到的帳號清單（不含密碼） */
export type Account = { username: string; role: Role; createdAt: string | null };

"use client";

import { useState } from "react";
import { formatCountdown } from "@/lib/date";
import type { OneTimeCode } from "@/lib/types";

/** 加上本機的到期時間：用伺服器給的剩餘時間換算，避免兩邊時鐘不同 */
export type CodeRow = OneTimeCode & { deadline: number };

export function toCodeRow(code: OneTimeCode, receivedAt: number): CodeRow {
  return { ...code, deadline: receivedAt + code.remainingMs };
}

export const secondaryButton =
  "rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100 disabled:opacity-50 dark:border-stone-800 dark:text-stone-300 dark:hover:bg-stone-800";

function copyText(row: CodeRow, now: number) {
  const title = row.purpose === "register" ? "麻將計分板 邀請碼" : `麻將計分板 密碼重設碼（帳號 ${row.targetUsername}）`;
  return `${title}\n帳號：${row.code}\n密碼：${row.password}\n請在 ${formatCountdown(row.deadline - now)} 內到登入畫面輸入`;
}

type Props = {
  row: CodeRow;
  /** 目前時間，由外層每秒更新，用來顯示倒數 */
  now: number;
  onRevoke?: () => void;
  disabled?: boolean;
};

/** 一組一次性代碼：帳號、密碼、狀態、倒數，以及複製與作廢按鈕 */
export function CodeCard({ row, now, onRevoke, disabled }: Props) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(copyText(row, now));
      setCopyState("copied");
      setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      // 用 http 的區網位址開啟時，瀏覽器不允許寫入剪貼簿
      setCopyState("failed");
    }
  }

  const kind = row.purpose === "register" ? "邀請碼" : `重設碼 · ${row.targetUsername}`;
  const status = row.status === "pending" ? "尚未使用" : row.purpose === "register" ? "已登入，註冊中" : "已登入，設定新密碼中";

  return (
    <li className="flex flex-col gap-1 rounded-xl border border-stone-200 px-3 py-2 dark:border-stone-800">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-stone-500 dark:text-stone-400">{kind}</p>
          {row.status === "pending" ? (
            <p className="font-mono text-lg tabular-nums">
              帳號 <span className="font-bold">{row.code}</span>　密碼 <span className="font-bold">{row.password}</span>
            </p>
          ) : (
            <p className="font-mono text-lg tabular-nums text-stone-400 dark:text-stone-500">帳號 {row.code}</p>
          )}
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {status} · 剩 <span className="tabular-nums">{formatCountdown(row.deadline - now)}</span>
          </p>
        </div>
        {row.status === "pending" && (
          <button type="button" onClick={copy} className={secondaryButton}>
            {copyState === "copied" ? "已複製" : "複製"}
          </button>
        )}
        {onRevoke && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              if (window.confirm(`確定要作廢代碼 ${row.code} 嗎？`)) onRevoke();
            }}
            className="rounded-lg px-2 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            作廢
          </button>
        )}
      </div>
      {copyState === "failed" && (
        <p className="text-xs text-red-600 dark:text-red-400">這個瀏覽器無法自動複製，請手動抄下帳號和密碼</p>
      )}
    </li>
  );
}

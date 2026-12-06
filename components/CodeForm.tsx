"use client";

import { useEffect, useState } from "react";
import { callApi } from "@/lib/api-client";
import { formatCountdown } from "@/lib/date";
import { clearRenameHistory } from "@/lib/rename-history";

const inputClass =
  "rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100";
const hintClass = "text-xs text-stone-400 dark:text-stone-500";
const labelClass = "flex flex-col gap-1 text-sm text-stone-600 dark:text-stone-300";

const backToLogin = () =>
  callApi("/api/auth/logout", "POST").finally(() => {
    clearRenameHistory();
    window.location.reload();
  });

type Props = {
  /** register：用邀請碼註冊新帳號；reset：用重設碼設定新密碼 */
  purpose: "register" | "reset";
  /** 重設碼要重設的帳號 */
  username: string | null;
  remainingMs: number;
};

/** 用一次性代碼登入後的畫面。這裡的檢查只是方便輸入，真正的檢查在後端 API */
export function CodeForm({ purpose, username, remainingMs }: Props) {
  const [left, setLeft] = useState(remainingMs);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isRegister = purpose === "register";

  useEffect(() => {
    const deadline = Date.now() + remainingMs;
    const timer = setInterval(() => setLeft(Math.max(0, deadline - Date.now())), 1000);
    return () => clearInterval(timer);
  }, [remainingMs]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (form.get("password") !== form.get("confirm")) {
      setError("兩次輸入的密碼不同");
      return;
    }
    setPending(true);
    setError(null);
    try {
      if (isRegister)
        await callApi("/api/auth/register", "POST", { username: form.get("username"), password: form.get("password") });
      else await callApi("/api/auth/reset-password", "POST", { password: form.get("password") });
      clearRenameHistory();
      window.location.reload();
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }

  const expired = left <= 0;
  const action = isRegister ? "註冊" : "設定新密碼";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-6 px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
          {isRegister ? "註冊帳號" : "重設密碼"}
        </h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          {expired ? (
            `時間已過，請向管理員索取新的${isRegister ? "邀請碼" : "重設碼"}`
          ) : (
            <>
              請在 <span className="font-medium tabular-nums text-stone-800 dark:text-stone-200">{formatCountdown(left)}</span>{" "}
              內完成{action}
            </>
          )}
        </p>
      </div>
      <form
        method="post"
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
      >
        {isRegister ? (
          <label className={labelClass}>
            帳號
            <input
              name="username"
              required
              minLength={3}
              maxLength={30}
              pattern="(?=.*[A-Za-z])[A-Za-z0-9_\-]+"
              title="3 ~ 30 個英數字、底線或減號，且至少要有一個英文字母"
              autoComplete="username"
              autoCapitalize="none"
              className={inputClass}
            />
            <span className={hintClass}>3 ~ 30 個英數字、底線或減號，至少一個英文字母</span>
          </label>
        ) : (
          <p className="text-sm text-stone-600 dark:text-stone-300">
            帳號：<span className="font-medium text-stone-900 dark:text-stone-100">{username}</span>
            {/* 讓瀏覽器的密碼管理員知道新密碼屬於哪個帳號 */}
            <input type="hidden" name="username" value={username ?? ""} autoComplete="username" />
          </p>
        )}
        <label className={labelClass}>
          {isRegister ? "密碼" : "新密碼"}
          <input name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={inputClass} />
          <span className={hintClass}>至少 8 個字</span>
        </label>
        <label className={labelClass}>
          確認密碼
          <input name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={inputClass} />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending || expired}
          className="rounded-lg bg-stone-900 px-4 py-2 font-medium text-white hover:bg-stone-700 disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
        >
          {pending ? "處理中…" : action}
        </button>
        <button
          type="button"
          onClick={backToLogin}
          className="text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
        >
          返回登入畫面
        </button>
      </form>
    </div>
  );
}

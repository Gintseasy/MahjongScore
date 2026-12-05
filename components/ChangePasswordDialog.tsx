"use client";

import { useState } from "react";
import { callApi } from "@/lib/api-client";
import { ModalDialog } from "./ModalDialog";

const inputClass =
  "rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100";
const labelClass = "flex flex-col gap-1 text-sm text-stone-600 dark:text-stone-300";

/** 「修改密碼」連結與視窗，所有登入者都能使用 */
export function ChangePasswordButton({ username }: { username: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="ml-2 underline underline-offset-4 hover:text-stone-900 dark:hover:text-stone-100"
      >
        修改密碼
      </button>
      {open && <ChangePasswordDialog username={username} onClose={() => setOpen(false)} />}
    </>
  );
}

function ChangePasswordDialog({ username, onClose }: { username: string; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (form.get("newPassword") !== form.get("confirm")) {
      setError("兩次輸入的新密碼不同");
      return;
    }
    setPending(true);
    setError(null);
    try {
      await callApi("/api/auth/password", "POST", {
        currentPassword: form.get("currentPassword"),
        newPassword: form.get("newPassword"),
      });
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <ModalDialog title="修改密碼" onClose={onClose}>
      {done ? (
        <p className="py-4 text-sm text-stone-600 dark:text-stone-300">
          密碼已更新。其他裝置上的登入都已失效，需要用新密碼重新登入；這台裝置會保持登入。
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-4">
          {/* 讓瀏覽器的密碼管理員知道新密碼屬於哪個帳號 */}
          <input type="hidden" name="username" value={username} autoComplete="username" />
          <label className={labelClass}>
            目前的密碼
            <input name="currentPassword" type="password" required maxLength={200} autoComplete="current-password" className={inputClass} />
          </label>
          <label className={labelClass}>
            新密碼
            <input name="newPassword" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={inputClass} />
            <span className="text-xs text-stone-400 dark:text-stone-500">至少 8 個字</span>
          </label>
          <label className={labelClass}>
            確認新密碼
            <input name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={inputClass} />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-stone-900 px-4 py-2 font-medium text-white hover:bg-stone-700 disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
          >
            {pending ? "更新中…" : "更新密碼"}
          </button>
        </form>
      )}
    </ModalDialog>
  );
}

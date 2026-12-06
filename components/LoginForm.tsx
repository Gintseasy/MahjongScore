"use client";

import { useState } from "react";
import { callApi } from "@/lib/api-client";
import { clearRenameHistory } from "@/lib/rename-history";

const inputClass =
  "rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100";

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    try {
      await callApi("/api/auth/login", "POST", { username: form.get("username"), password: form.get("password") });
      clearRenameHistory();
      window.location.reload();
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-6 px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-50">麻將計分板</h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">請先登入</p>
      </div>
      {/* method="post"：萬一 JavaScript 還沒載入就送出，密碼也不會出現在網址 */}
      <form
        method="post"
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900"
      >
        <label className="flex flex-col gap-1 text-sm text-stone-600 dark:text-stone-300">
          帳號
          <input name="username" required maxLength={50} autoComplete="username" autoCapitalize="none" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm text-stone-600 dark:text-stone-300">
          密碼
          <input
            name="password"
            type="password"
            required
            maxLength={200}
            autoComplete="current-password"
            className={inputClass}
          />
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
          {pending ? "登入中…" : "登入"}
        </button>
      </form>
    </div>
  );
}

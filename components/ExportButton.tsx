"use client";

import { useState } from "react";
import { getTodayKey } from "@/lib/date";

/** 下載全部對局的 CSV 備份。檔名用瀏覽器端的日期，避免伺服器時區不同而差一天 */
export function ExportButton() {
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setPending(true);
    try {
      const res = await fetch("/api/export").catch(() => {
        throw new Error("無法連線到伺服器");
      });
      if (!res.ok) {
        if (res.status === 401) window.location.reload();
        const data = await res.json().catch(() => null);
        throw new Error(data?.error ?? "匯出失敗，請稍後再試");
      }
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `mahjong-backup-${getTodayKey()}.csv`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      window.alert((error as Error).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className="rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100 disabled:opacity-50 dark:border-stone-800 dark:text-stone-300 dark:hover:bg-stone-800"
    >
      {pending ? "匯出中…" : "匯出備份"}
    </button>
  );
}

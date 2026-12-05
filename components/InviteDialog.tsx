"use client";

import { useState } from "react";
import { callApi } from "@/lib/api-client";
import type { OneTimeCode } from "@/lib/types";
import { CodeCard, secondaryButton, toCodeRow, type CodeRow } from "./CodeCard";
import { ModalDialog, useNow } from "./ModalDialog";

const fetchRows = () =>
  callApi<{ codes: OneTimeCode[] }>("/api/codes").then(({ codes }) => {
    const receivedAt = Date.now();
    return codes.map((c) => toCodeRow(c, receivedAt));
  });

/** 管理員的「邀請碼」按鈕與視窗：產生邀請碼，查看、作廢所有有效的代碼（含重設碼） */
export function InviteButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={secondaryButton}>
        邀請碼
      </button>
      {open && <InviteDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function InviteDialog({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<CodeRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const now = useNow(() => fetchRows().then(setRows, (err: Error) => setError(err.message)));

  async function run(action: () => Promise<unknown>) {
    setPending(true);
    setError(null);
    try {
      await action();
      setRows(await fetchRows());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  }

  const visible = rows?.filter((r) => r.deadline > now) ?? [];

  return (
    <ModalDialog title="邀請碼" onClose={onClose}>
      <p className="mb-4 text-sm text-stone-500 dark:text-stone-400">
        把帳號和密碼告訴要加入的朋友，他在登入畫面輸入後就能註冊成會員。每組 10 分鐘內有效，只能使用一次。
      </p>

      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => callApi("/api/codes", "POST"))}
        className="mb-4 w-full rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
      >
        產生新的邀請碼
      </button>

      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <h3 className="mb-2 text-sm font-medium text-stone-700 dark:text-stone-300">目前有效的代碼（含重設碼）</h3>
      {rows === null ? (
        <p className="py-4 text-center text-sm text-stone-500 dark:text-stone-400">載入中…</p>
      ) : visible.length === 0 ? (
        <p className="py-4 text-center text-sm text-stone-500 dark:text-stone-400">目前沒有有效的代碼</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((row) => (
            <CodeCard
              key={row.code}
              row={row}
              now={now}
              disabled={pending}
              onRevoke={() => run(() => callApi(`/api/codes/${row.code}`, "DELETE"))}
            />
          ))}
        </ul>
      )}
    </ModalDialog>
  );
}

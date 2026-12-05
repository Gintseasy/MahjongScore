"use client";

import { useState } from "react";
import { callApi } from "@/lib/api-client";
import { formatDateKey } from "@/lib/date";
import type { Account, OneTimeCode } from "@/lib/types";
import { CodeCard, secondaryButton, toCodeRow, type CodeRow } from "./CodeCard";
import { ModalDialog, useNow } from "./ModalDialog";

const fetchAccounts = () => callApi<{ accounts: Account[] }>("/api/users").then((data) => data.accounts);

const requestResetCode = (username: string) =>
  callApi<Pick<OneTimeCode, "code" | "password" | "remainingMs">>(
    `/api/users/${encodeURIComponent(username)}/reset-code`,
    "POST",
  ).then((code) => toCodeRow({ ...code, purpose: "reset", targetUsername: username, status: "pending" }, Date.now()));

/** ISO 時間 → 2026/12/05（瀏覽器的時區） */
function formatDate(iso: string) {
  const d = new Date(iso);
  return formatDateKey(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
}

/** 管理員的「帳號管理」按鈕與視窗：查看所有帳號，替一般會員產生重設碼 */
export function AccountsButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={secondaryButton}>
        帳號管理
      </button>
      {open && <AccountsDialog onClose={() => setOpen(false)} />}
    </>
  );
}

function AccountsDialog({ onClose }: { onClose: () => void }) {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  /** 這次開啟視窗後產生的重設碼，依帳號存放 */
  const [resetCodes, setResetCodes] = useState<Record<string, CodeRow>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const now = useNow(() => fetchAccounts().then(setAccounts, (err: Error) => setError(err.message)));

  async function createResetCode(username: string) {
    setPending(username);
    setError(null);
    try {
      const row = await requestResetCode(username);
      setResetCodes((rc) => ({ ...rc, [username]: row }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(null);
    }
  }

  async function deleteAccount(username: string) {
    if (
      !window.confirm(
        `確定要刪除帳號 ${username} 嗎？\n\n對方會立刻被登出，之後無法再登入。對局紀錄不受影響。\n刪除後無法復原，如果要讓他回來，需要重新給他邀請碼註冊。`,
      )
    )
      return;
    setPending(username);
    setError(null);
    try {
      await callApi(`/api/users/${encodeURIComponent(username)}`, "DELETE");
      setAccounts((list) => list?.filter((a) => a.username !== username) ?? null);
      setResetCodes((rc) => Object.fromEntries(Object.entries(rc).filter(([name]) => name !== username)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(null);
    }
  }

  return (
    <ModalDialog title="帳號管理" onClose={onClose}>
      <p className="mb-4 text-sm text-stone-500 dark:text-stone-400">
        會員忘記密碼時，按「產生重設碼」，把帳號和密碼告訴他，他就能自己設定新密碼。管理員帳號不能在這裡重設密碼或刪除，只能用指令處理。
      </p>

      {error && (
        <p role="alert" className="mb-3 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {accounts === null ? (
        <p className="py-4 text-center text-sm text-stone-500 dark:text-stone-400">{error ? "" : "載入中…"}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-stone-200 dark:divide-stone-800">
          {accounts.map((a) => {
            const code = resetCodes[a.username];
            return (
              <li key={a.username} className="flex flex-col gap-2 py-2.5">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {a.username}
                      <span
                        className={`ml-2 rounded px-1.5 py-0.5 text-xs font-normal ${
                          a.role === "admin"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                            : "bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300"
                        }`}
                      >
                        {a.role === "admin" ? "管理員" : "會員"}
                      </span>
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      註冊日期：{a.createdAt ? formatDate(a.createdAt) : "未記錄"}
                    </p>
                  </div>
                  {a.role === "member" && (
                    <>
                      <button
                        type="button"
                        disabled={pending !== null}
                        onClick={() => createResetCode(a.username)}
                        className={secondaryButton}
                      >
                        {code ? "重新產生" : "產生重設碼"}
                      </button>
                      <button
                        type="button"
                        disabled={pending !== null}
                        onClick={() => deleteAccount(a.username)}
                        className="rounded-lg px-2 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        刪除
                      </button>
                    </>
                  )}
                </div>
                {code && code.deadline > now && (
                  <ul>
                    <CodeCard row={code} now={now} />
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </ModalDialog>
  );
}

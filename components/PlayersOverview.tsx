"use client";

import { useMemo, useState } from "react";
import { callApi } from "@/lib/api-client";
import { formatDateKey, lastYearRange, thisYearRange } from "@/lib/date";
import { recordRename, useRenameHistory } from "@/lib/rename-history";
import { getStatsInRange } from "@/lib/stats";
import type { Session } from "@/lib/types";
import { BarChart } from "./BarChart";
import { formatScore } from "./PlayerList";

type Props = {
  sessions: Session[];
  names: string[];
  /** 只決定是否顯示改名／復原按鈕，實際權限由後端 API 檢查 */
  isAdmin: boolean;
  onChanged: () => Promise<void>;
};

const PERIODS = [
  { key: "this", label: "今年度", getRange: thisYearRange },
  { key: "last", label: "去年度", getRange: lastYearRange },
] as const;

/** 玩家總覽：玩家名單、今年度／去年度分數與場次排行；管理員另外可以改名 */
export function PlayersOverview({ sessions, names, isAdmin, onChanged }: Props) {
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>(PERIODS[0]);
  const range = useMemo(() => period.getRange(), [period]);
  const [editing, setEditing] = useState<string | null>(null);
  const history = useRenameHistory();
  const [undoError, setUndoError] = useState<string | null>(null);
  const [undoing, setUndoing] = useState<string | null>(null);

  /** 把玩家改回這次登入時的原本名字；原本的名字被別人用了就不改，並說明是誰擋住 */
  async function handleUndo(name: string) {
    const original = history[name];
    if (!original) return;
    setUndoError(null);
    if (names.includes(original)) {
      const blockerOriginal = history[original];
      setUndoError(
        blockerOriginal
          ? `無法復原：「${original}」目前是另一位玩家（原本叫${blockerOriginal}）在使用，請先把那位玩家改名或復原。`
          : `無法復原：「${original}」目前是另一位玩家在使用，請先把那位玩家改名。`,
      );
      return;
    }
    if (!window.confirm(`確定將玩家名字（${name}）復原為（${original}）嗎？`)) return;
    setUndoing(name);
    try {
      await callApi("/api/players", "PUT", { name, newName: original });
      recordRename(name, original);
      await onChanged();
    } catch (err) {
      setUndoError((err as Error).message);
    } finally {
      setUndoing(null);
    }
  }

  const stats = useMemo(
    () =>
      names
        .map((name) => {
          const { total, played } = getStatsInRange(sessions, name, range.start, range.end);
          return { name, total, count: played.length };
        })
        .filter((s) => s.count > 0),
    [sessions, names, range],
  );
  const sortedNames = useMemo(() => [...names].sort((a, b) => a.localeCompare(b, "zh-Hant")), [names]);
  const rangeLabel = `${formatDateKey(range.start)} ～ ${formatDateKey(range.end)}`;

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
        <h3 className="font-semibold text-stone-900 dark:text-stone-50">目前的玩家（{names.length} 人）</h3>
        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {sortedNames.map((name) => (
            <li
              key={name}
              className="flex min-h-12 items-center justify-between gap-2 rounded-lg bg-stone-100 px-3 py-2 dark:bg-stone-800/60"
            >
              {editing === name ? (
                <RenameForm name={name} onSaved={onChanged} onClose={() => setEditing(null)} />
              ) : (
                <>
                  <span className="min-w-0">
                    <span className="block truncate text-stone-900 dark:text-stone-50">{name}</span>
                    {history[name] && (
                      <span className="block truncate text-xs text-stone-500 dark:text-stone-400">
                        原本：{history[name]}
                      </span>
                    )}
                  </span>
                  {isAdmin && (
                    <span className="flex shrink-0 gap-3 text-sm">
                      {history[name] && (
                        <button
                          type="button"
                          disabled={undoing !== null}
                          onClick={() => handleUndo(name)}
                          aria-label={`把 ${name} 復原為 ${history[name]}`}
                          className="text-amber-700 underline underline-offset-4 hover:text-amber-900 disabled:opacity-40 dark:text-amber-400 dark:hover:text-amber-200"
                        >
                          {undoing === name ? "復原中…" : "復原"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setUndoError(null);
                          setEditing(name);
                        }}
                        aria-label={`修改 ${name} 的名稱`}
                        className="text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                      >
                        改名
                      </button>
                    </span>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
        {undoError && (
          <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
            {undoError}
          </p>
        )}
      </section>

      <div role="group" aria-label="統計年度" className="flex gap-1 self-start rounded-lg bg-stone-200/70 p-1 dark:bg-stone-800">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            aria-pressed={period.key === p.key}
            onClick={() => setPeriod(p)}
            className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
              period.key === p.key
                ? "bg-white text-stone-900 shadow-sm dark:bg-stone-600 dark:text-stone-50"
                : "text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BarChart
          title={`${period.label}分數排行`}
          subtitle={rangeLabel}
          colorClass="bg-red-600 dark:bg-red-500"
          negativeColorClass="bg-emerald-700 dark:bg-emerald-600"
          bars={[...stats]
            .sort((a, b) => b.total - a.total)
            .map((s) => ({ name: s.name, value: s.total, label: formatScore(s.total), detail: `${s.count} 場` }))}
        />
        <BarChart
          title={`${period.label}遊玩場次排行`}
          subtitle={rangeLabel}
          colorClass="bg-[#2a78d6] dark:bg-[#3987e5]"
          bars={[...stats]
            .sort((a, b) => b.count - a.count)
            .map((s) => ({ name: s.name, value: s.count, label: `${s.count} 場`, detail: `累計 ${formatScore(s.total)}` }))}
        />
      </div>
    </div>
  );
}

type RenameProps = { name: string; onSaved: () => Promise<void>; onClose: () => void };

function RenameForm({ name, onSaved, onClose }: RenameProps) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const newName = value.trim();
    if (newName === name) return onClose();
    if (!window.confirm(`確定將玩家名字（${name}）更改為（${newName}）嗎？`)) return;
    setPending(true);
    setError(null);
    try {
      await callApi("/api/players", "PUT", { name, newName });
      recordRename(name, newName);
      await onSaved();
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-1">
      <div className="flex items-center gap-2 text-sm">
        <input
          aria-label={`${name} 的新名稱`}
          autoFocus
          required
          maxLength={20}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-w-0 flex-1 rounded border border-stone-300 bg-white px-2 py-1 text-stone-900 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
        />
        <button type="submit" disabled={pending} className="shrink-0 font-medium text-stone-900 disabled:opacity-40 dark:text-stone-50">
          儲存
        </button>
        <button type="button" onClick={onClose} className="shrink-0 text-stone-500 dark:text-stone-400">
          取消
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}

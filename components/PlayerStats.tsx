"use client";

import { useMemo, useState } from "react";
import type { Session } from "@/lib/types";
import { formatDateKey, halfYearRange } from "@/lib/date";
import { getPlayPeriod, getStatsInRange } from "@/lib/stats";
import { formatScore, scoreColor } from "./PlayerList";

type Range = { start: string; end: string };

type Props = {
  name: string;
  sessions: Session[];
  /** 點選場數時，列出該統計內的場次 */
  onShowSessions: (title: string, sessions: Session[]) => void;
};

export function PlayerStats({ name, sessions, onShowSessions }: Props) {
  const [draft, setDraft] = useState<Range>(halfYearRange);
  const [applied, setApplied] = useState<Range>(draft);

  const period = useMemo(() => getPlayPeriod(sessions, name), [sessions, name]);
  const stats = useMemo(
    () => getStatsInRange(sessions, name, applied.start, applied.end),
    [sessions, name, applied],
  );

  const error =
    !draft.start || !draft.end ? "請選擇開始與結束日期" : draft.start > draft.end ? "開始日期不能晚於結束日期" : null;
  const isDirty = draft.start !== applied.start || draft.end !== applied.end;

  const rangeLabel = `${formatDateKey(applied.start)} ～ ${formatDateKey(applied.end)}`;

  const counts = [
    { label: "遊玩場數", list: stats.played },
    // 沒拿過第一就不顯示
    ...(stats.wins.length > 0 ? [{ label: "得分第一", list: stats.wins }] : []),
  ];

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-2xl font-bold text-stone-900 dark:text-stone-50">{name}</h3>

      {/* 1. 遊玩期間 */}
      <section className="rounded-xl bg-stone-100 p-4 dark:bg-stone-800/60">
        <h4 className="text-xs font-medium text-stone-500 dark:text-stone-400">遊玩期間</h4>
        <p className="mt-1 text-lg font-semibold tabular-nums text-stone-900 dark:text-stone-50">
          {period ? `${formatDateKey(period.first)} ～ ${formatDateKey(period.last)}` : "—"}
        </p>
        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">第一場 ～ 最後一場</p>
      </section>

      {/* 統計區間設定 */}
      <section className="rounded-xl border border-stone-200 p-4 dark:border-stone-700">
        <h4 className="text-xs font-medium text-stone-500 dark:text-stone-400">統計區間</h4>
        <form
          className="mt-2 flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!error) setApplied(draft);
          }}
        >
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="開始日期"
              value={draft.start}
              onChange={(e) => setDraft((r) => ({ ...r, start: e.target.value }))}
              className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm tabular-nums text-stone-900 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100 dark:[color-scheme:dark]"
            />
            <span className="text-stone-400">～</span>
            <input
              type="date"
              aria-label="結束日期"
              value={draft.end}
              onChange={(e) => setDraft((r) => ({ ...r, end: e.target.value }))}
              className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm tabular-nums text-stone-900 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100 dark:[color-scheme:dark]"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
            <button
              type="submit"
              disabled={!!error || !isDirty}
              className="shrink-0 rounded-lg bg-stone-900 px-4 py-1.5 text-sm font-medium text-white transition-opacity hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
            >
              更新統計
            </button>
          </div>
        </form>
      </section>

      <div className="grid grid-cols-2 gap-3">
        {/* 2. 累計得分 */}
        <section className="rounded-xl bg-stone-100 p-4 dark:bg-stone-800/60">
          <h4 className="text-xs font-medium text-stone-500 dark:text-stone-400">累計得分</h4>
          <p className={`mt-1 text-2xl font-bold tabular-nums ${scoreColor(stats.total)}`}>
            {formatScore(stats.total)}
          </p>
          <p className="mt-1 text-[11px] leading-tight tabular-nums text-stone-500 dark:text-stone-400">{rangeLabel}</p>
        </section>

        {/* 3. 遊玩場數、得分第一（點數字列出場次） */}
        <section className="rounded-xl bg-stone-100 p-4 dark:bg-stone-800/60">
          <div className="grid grid-cols-2 gap-2">
            {counts.map(({ label, list }) => (
              <div key={label}>
                <h4 className="text-xs font-medium text-stone-500 dark:text-stone-400">{label}</h4>
                <p className="mt-1 whitespace-nowrap text-2xl font-bold tabular-nums text-stone-900 dark:text-stone-50">
                  {list.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => onShowSessions(`${label} ${list.length} 場（${rangeLabel}）`, list)}
                      aria-label={`列出${label}的 ${list.length} 場`}
                      className="cursor-pointer underline decoration-stone-300 decoration-dotted decoration-2 underline-offset-4 hover:decoration-stone-500 dark:decoration-stone-600"
                    >
                      {list.length}
                    </button>
                  ) : (
                    0
                  )}
                  <span className="ml-1 text-sm font-medium text-stone-500 dark:text-stone-400">場</span>
                </p>
              </div>
            ))}
          </div>
          <p className="mt-1 text-[11px] leading-tight tabular-nums text-stone-500 dark:text-stone-400">{rangeLabel}</p>
        </section>
      </div>
    </div>
  );
}

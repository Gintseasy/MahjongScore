"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { Session } from "@/lib/types";
import { getTodayKey, parseDateKey, shiftMonth, type YearMonth } from "@/lib/date";
import { CalendarView } from "./CalendarView";
import { CompactView } from "./CompactView";
import { SessionDialog } from "./SessionDialog";

type ViewMode = "calendar" | "compact";

type Props = {
  sessions: Session[];
  /** 預設顯示的月份（伺服器端決定，避免在預先渲染時讀取現在時間） */
  initialMonth: YearMonth;
};

function currentYearMonth(): YearMonth {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

const subscribeNoop = () => () => {};

export function ScoreBoard({ sessions, initialMonth }: Props) {
  const [yearMonth, setYearMonth] = useState<YearMonth>(initialMonth);
  const [view, setView] = useState<ViewMode>("calendar");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  // 「今天」只在瀏覽器端計算，伺服器端預先渲染時為 null
  const todayKey = useSyncExternalStore(subscribeNoop, getTodayKey, () => null);

  const sessionsByDate = useMemo(() => new Map(sessions.map((s) => [s.date, s])), [sessions]);
  const selectedSession = selectedDate ? sessionsByDate.get(selectedDate) : undefined;

  const monthSessions = useMemo(
    () =>
      sessions
        .filter((s) => {
          const { year, month } = parseDateKey(s.date);
          return year === yearMonth.year && month === yearMonth.month;
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    [sessions, yearMonth],
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-50">MahjongScore</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">朋友麻將計分紀錄</p>
        </div>

        <div className="flex rounded-lg border border-stone-200 bg-stone-100 p-0.5 text-sm dark:border-stone-800 dark:bg-stone-900">
          {(
            [
              ["calendar", "月曆"],
              ["compact", "只看有資料的日期"],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              aria-pressed={view === mode}
              className={`rounded-md px-3 py-1.5 transition-colors ${
                view === mode
                  ? "bg-white font-medium text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-50"
                  : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <nav className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setYearMonth((m) => shiftMonth(m, -1))}
          aria-label="上個月"
          className="flex size-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-800 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          ‹
        </button>
        <h2 className="min-w-36 text-center text-lg font-semibold tabular-nums text-stone-900 dark:text-stone-50">
          {yearMonth.year} 年 {yearMonth.month} 月
        </h2>
        <button
          type="button"
          onClick={() => setYearMonth((m) => shiftMonth(m, 1))}
          aria-label="下個月"
          className="flex size-9 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-800 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          ›
        </button>
        <button
          type="button"
          onClick={() => setYearMonth(currentYearMonth())}
          className="ml-1 rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100 dark:border-stone-800 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          本月
        </button>
        <span className="ml-auto text-sm text-stone-500 dark:text-stone-400">
          本月 <span className="font-medium tabular-nums text-stone-800 dark:text-stone-200">{monthSessions.length}</span> 天有對局
        </span>
      </nav>

      {view === "calendar" ? (
        <CalendarView
          yearMonth={yearMonth}
          sessionsByDate={sessionsByDate}
          todayKey={todayKey}
          onSelectDate={setSelectedDate}
        />
      ) : (
        <CompactView sessions={monthSessions} todayKey={todayKey} onSelectDate={setSelectedDate} />
      )}

      {selectedSession && (
        <SessionDialog
          key={selectedSession.date}
          session={selectedSession}
          allSessions={sessions}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  );
}

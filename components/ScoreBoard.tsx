"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { callApi } from "@/lib/api-client";
import type { Session, User } from "@/lib/types";
import { getTodayKey, parseDateKey, shiftMonth, type YearMonth } from "@/lib/date";
import { clearRenameHistory } from "@/lib/rename-history";
import { AddGameDialog } from "./AddGameDialog";
import { CalendarView } from "./CalendarView";
import { CompactView } from "./CompactView";
import { AccountsButton } from "./AccountsDialog";
import { ChangePasswordButton } from "./ChangePasswordDialog";
import { ExportButton } from "./ExportButton";
import { InviteButton } from "./InviteDialog";
import { PlayersOverview } from "./PlayersOverview";
import { SessionDialog } from "./SessionDialog";

type ViewMode = "calendar" | "compact" | "players";

const VIEWS: [ViewMode, string][] = [
  ["calendar", "月曆"],
  ["compact", "只看有資料的日期"],
];
const ADMIN_VIEWS: [ViewMode, string][] = [...VIEWS, ["players", "玩家總覽"]];

type Props = {
  sessions: Session[];
  /** 預設顯示的月份 */
  initialMonth: YearMonth;
  /** 只用來決定顯示哪些按鈕，實際權限由後端 API 檢查 */
  user: User;
  /** 資料異動後重新載入 */
  onChanged: () => Promise<void>;
};

function currentYearMonth(): YearMonth {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

const subscribeNoop = () => () => {};

export function ScoreBoard({ sessions, initialMonth, user, onChanged }: Props) {
  const [yearMonth, setYearMonth] = useState<YearMonth>(initialMonth);
  const [view, setView] = useState<ViewMode>("calendar");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const isAdmin = user.role === "admin";
  // 「今天」只在瀏覽器端計算，伺服器端預先渲染時為 null
  const todayKey = useSyncExternalStore(subscribeNoop, getTodayKey, () => null);

  const sessionsByDate = useMemo(() => new Map(sessions.map((s) => [s.date, s])), [sessions]);
  const knownNames = useMemo(() => [...new Set(sessions.flatMap((s) => s.players.map((p) => p.name)))], [sessions]);
  // 輸入名字用的快速按鈕：常出現的玩家排前面（另外算一份，不影響玩家總覽的順序）
  const frequentNames = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of sessions) for (const p of s.players) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
    return [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b, "zh-Hant"));
  }, [sessions]);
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
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 dark:text-stone-50">麻將計分板</h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">每一局，都記得清清楚楚</p>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            {user.username}（{isAdmin ? "管理員" : "會員"}）
            <button
              type="button"
              onClick={() =>
                callApi("/api/auth/logout", "POST").finally(() => {
                  clearRenameHistory();
                  window.location.reload();
                })
              }
              className="ml-2 underline underline-offset-4 hover:text-stone-900 dark:hover:text-stone-100"
            >
              登出
            </button>
            <ChangePasswordButton username={user.username} />
          </p>
        </div>

        <div className="flex rounded-lg border border-stone-200 bg-stone-100 p-0.5 text-sm dark:border-stone-800 dark:bg-stone-900">
          {(isAdmin ? ADMIN_VIEWS : VIEWS).map(([mode, label]) => (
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

      {view !== "players" && (
      <nav className="flex flex-wrap items-center gap-2">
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
        {isAdmin && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="rounded-lg bg-stone-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
          >
            新增對局
          </button>
        )}
        {isAdmin && <ExportButton />}
        {isAdmin && <InviteButton />}
        {isAdmin && <AccountsButton />}
        <span className="ml-auto text-sm text-stone-500 dark:text-stone-400">
          本月 <span className="font-medium tabular-nums text-stone-800 dark:text-stone-200">{monthSessions.length}</span> 天有對局
        </span>
      </nav>
      )}

      {view === "calendar" ? (
        <CalendarView
          yearMonth={yearMonth}
          sessionsByDate={sessionsByDate}
          todayKey={todayKey}
          onSelectDate={setSelectedDate}
        />
      ) : view === "players" ? (
        <PlayersOverview sessions={sessions} names={knownNames} onChanged={onChanged} />
      ) : (
        <CompactView sessions={monthSessions} todayKey={todayKey} onSelectDate={setSelectedDate} />
      )}

      {selectedSession && (
        <SessionDialog
          key={selectedSession.date}
          session={selectedSession}
          allSessions={sessions}
          todayKey={todayKey}
          onSelectDate={setSelectedDate}
          isAdmin={isAdmin}
          knownNames={frequentNames}
          onChanged={onChanged}
          onClose={() => setSelectedDate(null)}
        />
      )}

      {adding && <AddGameDialog knownNames={frequentNames} onSaved={onChanged} onClose={() => setAdding(false)} />}
    </div>
  );
}

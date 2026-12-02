import type { Session } from "@/lib/types";
import { WEEKDAYS, monthGrid, toDateKey, type YearMonth } from "@/lib/date";
import { PlayerList } from "./PlayerList";

type Props = {
  yearMonth: YearMonth;
  sessionsByDate: Map<string, Session>;
  todayKey: string | null;
  onSelectDate: (date: string) => void;
};

export function CalendarView({ yearMonth, sessionsByDate, todayKey, onSelectDate }: Props) {
  const cells = monthGrid(yearMonth);

  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <div className="min-w-[880px]">
        <div className="grid grid-cols-7 border-b border-stone-200 bg-stone-50 dark:border-stone-800 dark:bg-stone-900/60">
          {WEEKDAYS.map((w, i) => (
            <div
              key={w}
              className={`py-2 text-center text-xs font-medium ${
                i === 0 || i === 6 ? "text-red-500/80" : "text-stone-500 dark:text-stone-400"
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map((day, i) => {
            const isLastCol = i % 7 === 6;
            const isLastRow = i >= cells.length - 7;
            const border = `${isLastCol ? "" : "border-r"} ${isLastRow ? "" : "border-b"} border-stone-200 dark:border-stone-800`;

            if (day === null) {
              return <div key={`empty-${i}`} className={`min-h-36 bg-stone-50/60 dark:bg-stone-950/40 ${border}`} />;
            }

            const key = toDateKey(yearMonth.year, yearMonth.month, day);
            const session = sessionsByDate.get(key);
            const isToday = key === todayKey;

            const Cell = session ? "button" : "div";

            return (
              <Cell
                key={key}
                {...(session && {
                  type: "button" as const,
                  onClick: () => onSelectDate(key),
                  "aria-label": `查看 ${yearMonth.month}/${day} 對局`,
                })}
                className={`flex min-h-36 flex-col gap-1 p-1.5 text-left ${border} ${
                  session
                    ? "cursor-pointer transition-colors hover:bg-stone-50 focus-visible:relative focus-visible:outline-2 focus-visible:outline-stone-900 dark:hover:bg-stone-800/50 dark:focus-visible:outline-stone-100"
                    : ""
                }`}
              >
                <div className="flex w-full items-center justify-between px-1">
                  <span
                    className={`flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${
                      isToday
                        ? "bg-stone-900 font-semibold text-white dark:bg-stone-100 dark:text-stone-900"
                        : session
                          ? "font-semibold text-stone-900 dark:text-stone-100"
                          : "text-stone-400 dark:text-stone-600"
                    }`}
                  >
                    {day}
                  </span>
                  {session && (
                    <span className="text-[10px] text-stone-400 dark:text-stone-500">{session.players.length} 人</span>
                  )}
                </div>
                {session && (
                  <div className="w-full">
                    <PlayerList players={session.players} />
                  </div>
                )}
              </Cell>
            );
          })}
        </div>
      </div>
    </div>
  );
}

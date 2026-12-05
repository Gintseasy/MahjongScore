import type { Session } from "@/lib/types";
import { parseDateKey, weekdayOf } from "@/lib/date";
import { PlayerList } from "./PlayerList";

type Props = {
  sessions: Session[];
  todayKey: string | null;
  onSelectDate: (date: string) => void;
};

/** 精簡模式：只列出有資料的日期 */
export function CompactView({ sessions, todayKey, onSelectDate }: Props) {
  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 py-20 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400">
        這個月還沒有任何對局紀錄
      </div>
    );
  }

  // 跨年份時，日期要帶年份才分得出來
  const showYear = new Set(sessions.map((s) => parseDateKey(s.date).year)).size > 1;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {sessions.map((s) => {
        const { year, month, day } = parseDateKey(s.date);
        const weekday = weekdayOf(s.date);
        const isWeekend = weekday === "六" || weekday === "日";
        const isToday = s.date === todayKey;

        return (
          <button
            key={s.date}
            type="button"
            onClick={() => onSelectDate(s.date)}
            aria-label={`查看 ${month}/${day} 對局`}
            className={`flex cursor-pointer flex-col rounded-xl border bg-white p-3 text-left shadow-sm transition-shadow hover:shadow-md dark:bg-stone-900 ${
              isToday ? "border-stone-900 dark:border-stone-200" : "border-stone-200 dark:border-stone-800"
            }`}
          >
            <div className="mb-2 flex items-baseline justify-between px-1">
              <span className="flex items-baseline gap-1.5">
                <span className="text-lg font-semibold tabular-nums text-stone-900 dark:text-stone-50">
                  {showYear && `${year}/`}
                  {month}/{day}
                </span>
                <span className={`text-sm ${isWeekend ? "text-red-500/80" : "text-stone-500 dark:text-stone-400"}`}>
                  （{weekday}）
                </span>
                {isToday && (
                  <span className="rounded-full bg-stone-900 px-1.5 py-0.5 text-[10px] text-white dark:bg-stone-100 dark:text-stone-900">
                    今天
                  </span>
                )}
              </span>
              <span className="text-xs text-stone-400 dark:text-stone-500">{s.players.length} 人</span>
            </div>
            <PlayerList players={s.players} size="md" showRank />
          </button>
        );
      })}
    </div>
  );
}

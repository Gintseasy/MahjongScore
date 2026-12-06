export const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"];

export type YearMonth = { year: number; month: number }; // month: 1 ~ 12

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toDateKey(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function parseDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

export function weekdayOf(key: string) {
  const { year, month, day } = parseDateKey(key);
  return WEEKDAYS[new Date(year, month - 1, day).getDay()];
}

export function shiftMonth({ year, month }: YearMonth, delta: number): YearMonth {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** 今天的日期 key。會讀取現在時間，只能在瀏覽器端（事件處理或 client-only 的地方）呼叫 */
export function getTodayKey() {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** 日期 key 加減月份；遇到月底會自動夾到該月最後一天（例：8/31 往前 6 個月 → 2/28） */
export function addMonthsToKey(key: string, delta: number) {
  const { year, month, day } = parseDateKey(key);
  const target = shiftMonth({ year, month }, delta);
  const lastDay = new Date(target.year, target.month, 0).getDate();
  return toDateKey(target.year, target.month, Math.min(day, lastDay));
}

/** 日期 key 加減天數 */
export function addDaysToKey(key: string, delta: number) {
  const { year, month, day } = parseDateKey(key);
  const d = new Date(year, month - 1, day + delta);
  return toDateKey(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** 今年度（今年 1/1 ～ 今天）。會讀取現在時間，只能在瀏覽器端呼叫 */
export function thisYearRange() {
  const end = getTodayKey();
  return { start: toDateKey(parseDateKey(end).year, 1, 1), end };
}

/** 去年度（去年 1/1 ～ 12/31）。會讀取現在時間，只能在瀏覽器端呼叫 */
export function lastYearRange() {
  const year = new Date().getFullYear() - 1;
  return { start: toDateKey(year, 1, 1), end: toDateKey(year, 12, 31) };
}

/** 倒數計時顯示：125000 毫秒 → 2:05 */
export function formatCountdown(ms: number) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
}

/** 2026-11-03 → 2026/11/03 */
export function formatDateKey(key: string) {
  return key.replaceAll("-", "/");
}

/** 月曆格子：前面補空白（以星期日為一週開頭），後面補到滿一週 */
export function monthGrid({ year, month }: YearMonth): (number | null)[] {
  const firstWeekday = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = Array(firstWeekday).fill(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

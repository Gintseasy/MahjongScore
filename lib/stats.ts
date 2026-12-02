import type { Session } from "./types";

function sessionsOf(sessions: Session[], name: string) {
  return sessions.filter((s) => s.players.some((p) => p.name === name));
}

/** 遊玩期間：該玩家第一場與最後一場的日期 */
export function getPlayPeriod(sessions: Session[], name: string) {
  const dates = sessionsOf(sessions, name)
    .map((s) => s.date)
    .sort();
  if (dates.length === 0) return null;
  return { first: dates[0], last: dates[dates.length - 1] };
}

/** 指定日期區間（含頭尾）內的累計得分與場數 */
export function getStatsInRange(sessions: Session[], name: string, start: string, end: string) {
  let total = 0;
  let count = 0;
  for (const s of sessions) {
    if (s.date < start || s.date > end) continue;
    const player = s.players.find((p) => p.name === name);
    if (!player) continue;
    total += player.score;
    count += 1;
  }
  return { total, count };
}

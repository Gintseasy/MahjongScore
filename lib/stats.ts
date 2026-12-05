import type { PlayerScore, Session } from "./types";

/** 是否為該場第一名：最高分且大於 0，同分並列都算 */
export function isTopScore(players: PlayerScore[], score: number) {
  return score > 0 && players.every((p) => p.score <= score);
}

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

/** 指定日期區間（含頭尾）內的累計得分、遊玩場次與得分第一的場次（依日期排序） */
export function getStatsInRange(sessions: Session[], name: string, start: string, end: string) {
  let total = 0;
  const played: Session[] = [];
  const wins: Session[] = [];
  for (const s of sessions) {
    if (s.date < start || s.date > end) continue;
    const player = s.players.find((p) => p.name === name);
    if (!player) continue;
    total += player.score;
    played.push(s);
    if (isTopScore(s.players, player.score)) wins.push(s);
  }
  const byDate = (a: Session, b: Session) => a.date.localeCompare(b.date);
  return { total, played: played.sort(byDate), wins: wins.sort(byDate) };
}

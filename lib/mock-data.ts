import type { Session } from "./types";

// 暫時用的假資料，之後會改成從 MongoDB 讀取。
// 用固定種子的亂數產生，每次產生的結果都一樣。

const NAMES = ["阿明", "小華", "志偉", "佳玲", "阿傑", "小美", "建宏", "雅婷"];

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function generate(): Session[] {
  const rand = seededRandom(20261130);
  const sessions: Session[] = [];
  // 2026 年 9 月 ~ 11 月
  for (const month of [9, 10, 11]) {
    const daysInMonth = new Date(2026, month, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      if (rand() > 0.27) continue;

      const count = 4 + Math.floor(rand() * 3); // 4 ~ 6 人
      const pool = [...NAMES];
      const players = Array.from({ length: count }, () => {
        const name = pool.splice(Math.floor(rand() * pool.length), 1)[0];
        const score = Math.round((rand() * 4000 - 1000) / 10) * 10; // -1000 ~ 3000
        return { name, score };
      });

      sessions.push({ date: `2026-${pad(month)}-${pad(day)}`, players });
    }
  }
  return sessions;
}

export const mockSessions: Session[] = generate();

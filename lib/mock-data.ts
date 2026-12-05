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

/**
 * 產生總和為 0 的分數（10 的倍數，每人 -1000 ~ 3000）。
 * 先隨機取分數再扣掉平均值，四捨五入的誤差加到隨機一位玩家身上；
 * 有人超出範圍就重抽，因為用固定種子，重抽的結果每次也都一樣。
 */
function zeroSumScores(count: number, rand: () => number): number[] {
  for (;;) {
    const raw = Array.from({ length: count }, () => rand() * 3000 - 1000);
    const mean = raw.reduce((a, b) => a + b, 0) / count;
    const scores = raw.map((v) => Math.round((v - mean) / 10) * 10);
    const residual = scores.reduce((a, b) => a + b, 0);
    scores[Math.floor(rand() * count)] -= residual;
    if (scores.every((s) => s >= -1000 && s <= 3000)) return scores;
  }
}

function generate(): Session[] {
  const rand = seededRandom(20261130);
  const sessions: Session[] = [];
  // 2026 年 1 月 ~ 11 月
  for (let month = 1; month <= 11; month++) {
    const daysInMonth = new Date(2026, month, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
      if (rand() > 0.27) continue;

      const count = 4 + Math.floor(rand() * 5); // 4 ~ 8 人
      const pool = [...NAMES];
      const scores = zeroSumScores(count, rand);
      const players = scores.map((score) => {
        const name = pool.splice(Math.floor(rand() * pool.length), 1)[0];
        return { name, score };
      });

      sessions.push({ date: `2026-${pad(month)}-${pad(day)}`, players });
    }
  }
  return sessions;
}

export const mockSessions: Session[] = generate();

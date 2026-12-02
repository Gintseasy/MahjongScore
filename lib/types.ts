export type PlayerScore = {
  name: string;
  /** 分數範圍：-1000 ~ 3000 */
  score: number;
};

export type Session = {
  /** 日期，格式 YYYY-MM-DD */
  date: string;
  /** 4 ~ 6 名玩家 */
  players: PlayerScore[];
};

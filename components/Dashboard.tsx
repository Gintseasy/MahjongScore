"use client";

import { useCallback, useEffect, useState } from "react";
import { callApi } from "@/lib/api-client";
import { getTodayKey, parseDateKey } from "@/lib/date";
import type { Session, User } from "@/lib/types";
import { ScoreBoard } from "./ScoreBoard";

const fetchGames = () => callApi<{ games: Session[] }>("/api/games").then((data) => data.games);

/** 登入後的主畫面：從後端 API 取得對局資料 */
export function Dashboard({ user }: { user: User }) {
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchGames().then(setSessions, (err: Error) => setError(err.message));
  }, []);

  const reload = useCallback(async () => setSessions(await fetchGames()), []);

  if (!sessions) {
    return <p className="py-20 text-center text-sm text-stone-500 dark:text-stone-400">{error ?? "載入中…"}</p>;
  }

  // 預設顯示最近一筆紀錄所在的月份（API 依日期排序），沒有資料就顯示本月
  const { year, month } = parseDateKey(sessions.at(-1)?.date ?? getTodayKey());
  return <ScoreBoard sessions={sessions} initialMonth={{ year, month }} user={user} onChanged={reload} />;
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { Session } from "@/lib/types";
import { parseDateKey, weekdayOf } from "@/lib/date";
import { PlayerList } from "./PlayerList";
import { PlayerStats } from "./PlayerStats";

type Props = {
  session: Session;
  /** 全部對局資料，用來計算玩家統計 */
  allSessions: Session[];
  onClose: () => void;
};

/** 點開日期格後的放大視窗；可點玩家名字查看玩家資料 */
export function SessionDialog({ session, allSessions, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [player, setPlayer] = useState<string | null>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const { year, month, day } = parseDateKey(session.date);
  const weekday = weekdayOf(session.date);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        // 點視窗外的暗色背景就關閉
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      aria-label={`${month}/${day} 對局`}
      className="session-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-stone-900 shadow-2xl backdrop:bg-stone-950/50 backdrop:backdrop-blur-[2px] dark:bg-stone-900 dark:text-stone-100"
    >
      <div className="flex flex-col gap-4 p-5">
        <header className="flex items-center justify-between gap-3">
          {player ? (
            <button
              type="button"
              onClick={() => setPlayer(null)}
              className="-ml-2 rounded-lg px-2 py-1 text-sm text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            >
              ‹ 返回 {month}/{day} 名單
            </button>
          ) : (
            <h2 className="flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums">
                {month}/{day}
              </span>
              <span className="text-sm text-stone-500 dark:text-stone-400">
                {year}（{weekday}）· {session.players.length} 人
              </span>
            </h2>
          )}
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="關閉"
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-xl leading-none text-stone-400 hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          >
            ×
          </button>
        </header>

        {player ? (
          <PlayerStats name={player} sessions={allSessions} />
        ) : (
          <>
            <PlayerList players={session.players} size="lg" showRank onPlayerClick={setPlayer} />
            <p className="text-center text-xs text-stone-400 dark:text-stone-500">點選玩家名字可查看玩家資料</p>
          </>
        )}
      </div>
    </dialog>
  );
}

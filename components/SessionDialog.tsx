"use client";

import { useEffect, useRef, useState } from "react";
import { callApi } from "@/lib/api-client";
import type { Session } from "@/lib/types";
import { parseDateKey, weekdayOf } from "@/lib/date";
import { CompactView } from "./CompactView";
import { GameForm } from "./GameForm";
import { PlayerList } from "./PlayerList";
import { PlayerStats } from "./PlayerStats";

type Props = {
  session: Session;
  /** 全部對局資料，用來計算玩家統計 */
  allSessions: Session[];
  todayKey: string | null;
  /** 從場次清單點選日期格時，切換到該日期 */
  onSelectDate: (date: string) => void;
  /** 只決定是否顯示修改／刪除按鈕，實際權限由後端 API 檢查 */
  isAdmin: boolean;
  knownNames: string[];
  onChanged: () => Promise<void>;
  onClose: () => void;
};

/** 點開日期格後的放大視窗；可點玩家名字查看玩家資料 */
export function SessionDialog({
  session,
  allSessions,
  todayKey,
  onSelectDate,
  isAdmin,
  knownNames,
  onChanged,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [player, setPlayer] = useState<string | null>(null);
  const [list, setList] = useState<{ title: string; sessions: Session[] } | null>(null);

  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!window.confirm(`確定要刪除 ${session.date} 的對局嗎？刪除後無法復原。`)) return;
    setError(null);
    try {
      await callApi(`/api/games/${session.date}`, "DELETE");
      onClose();
      await onChanged();
    } catch (err) {
      setError((err as Error).message);
    }
  }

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
      className={`session-dialog m-auto w-[calc(100%-2rem)] ${list ? "max-w-5xl" : "max-w-md"} rounded-2xl bg-white p-0 text-stone-900 shadow-2xl backdrop:bg-stone-950/50 backdrop:backdrop-blur-[2px] dark:bg-stone-900 dark:text-stone-100`}
    >
      <div className="flex flex-col gap-4 p-5">
        <header className="flex items-center justify-between gap-3">
          {player ? (
            <button
              type="button"
              onClick={() => (list ? setList(null) : setPlayer(null))}
              className="-ml-2 rounded-lg px-2 py-1 text-sm text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
            >
              {list ? `‹ 返回 ${player} 的資料` : `‹ 返回 ${month}/${day} 名單`}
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
          <>
            {/* 看清單時只隱藏統計，返回後才能保留已設定的統計區間 */}
            <div className={list ? "hidden" : undefined}>
              <PlayerStats
                name={player}
                sessions={allSessions}
                onShowSessions={(title, sessions) => setList({ title, sessions })}
              />
            </div>
            {list && (
              <>
                <h3 className="text-lg font-semibold tabular-nums">
                  {player} · {list.title}
                </h3>
                <CompactView
                  sessions={list.sessions}
                  todayKey={todayKey}
                  onSelectDate={(date) => {
                    setList(null);
                    setPlayer(null);
                    onSelectDate(date);
                  }}
                />
              </>
            )}
          </>
        ) : editing ? (
          <GameForm
            session={session}
            knownNames={knownNames}
            onSaved={async () => {
              await onChanged();
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <>
            <PlayerList players={session.players} size="lg" showRank onPlayerClick={setPlayer} />
            <p className="text-center text-xs text-stone-400 dark:text-stone-500">點選玩家名字可查看玩家資料</p>
            {error && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
            {isAdmin && (
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  className="rounded-lg border border-red-200 px-4 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
                >
                  刪除
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="rounded-lg border border-stone-200 px-4 py-1.5 text-sm text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                >
                  修改
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}

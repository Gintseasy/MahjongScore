"use client";

import { useState } from "react";
import { callApi } from "@/lib/api-client";
import { getTodayKey } from "@/lib/date";
import type { Session } from "@/lib/types";
import { MAX_PLAYERS, MAX_SCORE, MIN_PLAYERS, MIN_SCORE } from "@/lib/validation";

const inputClass =
  "min-w-0 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-900 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100 dark:[color-scheme:dark]";

type Row = { id: number; name: string; score: string };

type Props = {
  /** 有傳入時為修改（日期不可改），沒有則為新增 */
  session?: Session;
  /** 既有玩家名字（常出現的排前面），用於快速按鈕與輸入建議 */
  knownNames: string[];
  onSaved: () => Promise<void>;
  onCancel: () => void;
};

/** 新增／修改對局。這裡的檢查只是方便輸入，真正的權限與資料檢查在後端 API */
export function GameForm({ session, knownNames, onSaved, onCancel }: Props) {
  const [date, setDate] = useState(() => session?.date ?? getTodayKey());
  const [rows, setRows] = useState<Row[]>(() =>
    session
      ? session.players.map((p, id) => ({ id, name: p.name, score: String(p.score) }))
      : Array.from({ length: MIN_PLAYERS }, (_, id) => ({ id, name: "", score: "" })),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  /** 最後點過的名字欄位；按名字按鈕時優先填這一格 */
  const [activeRowId, setActiveRowId] = useState<number | null>(null);

  const update = (id: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const usedNames = new Set(rows.map((r) => r.name.trim()).filter(Boolean));

  /** 名字按鈕：填進最後點過的空白欄位，否則填第一個空白欄位；沒有空格時取代最後點過的欄位 */
  function pickName(name: string) {
    const active = rows.find((r) => r.id === activeRowId);
    const target =
      active && active.name.trim() === "" ? active : (rows.find((r) => r.name.trim() === "") ?? active);
    if (!target) return;
    update(target.id, { name });
    setActiveRowId(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const players = rows.map((r) => ({ name: r.name, score: Number(r.score) }));
    if (players.some((p) => !Number.isInteger(p.score) || p.score < MIN_SCORE || p.score > MAX_SCORE)) {
      setError(`分數必須是 ${MIN_SCORE} 到 ${MAX_SCORE} 的整數`);
      return;
    }
    const total = players.reduce((sum, p) => sum + p.score, 0);
    if (total !== 0 && !window.confirm(`分數總和為${total}，確定要送出嗎？`)) return;

    setPending(true);
    setError(null);
    try {
      if (session) await callApi(`/api/games/${session.date}`, "PUT", { players });
      else await callApi("/api/games", "POST", { date, players });
      await onSaved();
    } catch (err) {
      setError((err as Error).message);
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {!session && (
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="日期"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={`${inputClass} flex-1`}
          />
          <button
            type="button"
            onClick={() => setDate(getTodayKey())}
            className="shrink-0 rounded-lg border border-stone-200 px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            今天
          </button>
        </div>
      )}
      {rows.map((r, i) => (
        <div key={r.id} className="flex items-center gap-2">
          <input
            aria-label={`玩家 ${i + 1} 名字`}
            placeholder="玩家名字"
            required
            maxLength={20}
            list="known-names"
            value={r.name}
            onFocus={() => setActiveRowId(r.id)}
            onChange={(e) => update(r.id, { name: e.target.value })}
            className={`${inputClass} flex-1`}
          />
          {/* 部分手機的數字鍵盤沒有負號，所以提供 ± 按鈕切換正負 */}
          <button
            type="button"
            aria-label={`切換玩家 ${i + 1} 分數正負`}
            onClick={() =>
              update(r.id, { score: r.score.startsWith("-") ? r.score.slice(1) : `-${r.score}` })
            }
            className={`size-8 shrink-0 rounded-lg border text-sm font-medium ${
              r.score.startsWith("-")
                ? "border-red-300 bg-red-50 text-red-600 dark:border-red-700 dark:bg-red-950 dark:text-red-400"
                : "border-stone-300 text-stone-600 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-800"
            }`}
          >
            ±
          </button>
          <input
            type="text"
            inputMode="numeric"
            pattern="-?[0-9]+"
            title={`請輸入 ${MIN_SCORE} 到 ${MAX_SCORE} 的整數`}
            aria-label={`玩家 ${i + 1} 分數`}
            placeholder="分數"
            required
            value={r.score}
            onChange={(e) => {
              // 全形或其他減號統一成 "-"，只接受「可有負號的整數」
              const v = e.target.value.replace(/[－−–—]/g, "-");
              if (/^-?\d*$/.test(v)) update(r.id, { score: v });
            }}
            className={`${inputClass} w-20 tabular-nums`}
          />
          <button
            type="button"
            aria-label={`移除玩家 ${i + 1}`}
            disabled={rows.length <= MIN_PLAYERS}
            onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}
            className="size-7 shrink-0 rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-900 disabled:invisible dark:hover:bg-stone-800 dark:hover:text-stone-100"
          >
            ×
          </button>
        </div>
      ))}
      <datalist id="known-names">
        {knownNames.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      {/* 手機版 Chrome 按 datalist 的三角形不會展開選單，所以另外提供點一下就填入的名字按鈕 */}
      {knownNames.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="快速選擇玩家">
          {knownNames.map((n) => {
            const used = usedNames.has(n);
            return (
              <button
                key={n}
                type="button"
                disabled={used}
                onClick={() => pickName(n)}
                className="rounded-full border border-stone-300 px-2.5 py-1 text-sm text-stone-700 hover:bg-stone-100 disabled:border-transparent disabled:bg-stone-100 disabled:text-stone-400 dark:border-stone-600 dark:text-stone-200 dark:hover:bg-stone-800 dark:disabled:bg-stone-800 dark:disabled:text-stone-500"
              >
                {n}
              </button>
            );
          })}
        </div>
      )}
      {rows.length < MAX_PLAYERS && (
        <button
          type="button"
          onClick={() => setRows((rs) => [...rs, { id: Math.max(...rs.map((r) => r.id)) + 1, name: "", score: "" }])}
          className="rounded-lg border border-dashed border-stone-300 py-1.5 text-sm text-stone-500 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-400 dark:hover:bg-stone-800"
        >
          ＋ 增加玩家
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-stone-200 px-4 py-1.5 text-sm text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
        >
          取消
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-stone-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
        >
          {pending ? "儲存中…" : "儲存"}
        </button>
      </div>
    </form>
  );
}

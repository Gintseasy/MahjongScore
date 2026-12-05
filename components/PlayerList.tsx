import type { PlayerScore } from "@/lib/types";
import { isTopScore } from "@/lib/stats";

export function formatScore(score: number) {
  return score > 0 ? `+${score}` : String(score);
}

export function scoreColor(score: number) {
  if (score > 0) return "text-red-600 dark:text-red-400";
  if (score < 0) return "text-emerald-700 dark:text-emerald-400";
  return "text-stone-500 dark:text-stone-400";
}

const SIZES = {
  sm: { text: "text-xs", row: "px-1.5 py-0.5", gap: "gap-px" },
  md: { text: "text-sm", row: "px-2.5 py-1.5", gap: "gap-px" },
  lg: { text: "text-base", row: "px-3 py-2.5", gap: "gap-1" },
};

type Props = {
  players: PlayerScore[];
  size?: keyof typeof SIZES;
  showRank?: boolean;
  /** 有傳入時，玩家名字會變成可點選的按鈕 */
  onPlayerClick?: (name: string) => void;
};

/** 依分數由高到低列出玩家，第一名以底色標示 */
export function PlayerList({ players, size = "sm", showRank = false, onPlayerClick }: Props) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  const { text, row, gap } = SIZES[size];

  return (
    <ul className={`flex flex-col ${gap} ${text}`}>
      {sorted.map((p, i) => {
        const isTop = isTopScore(players, p.score);
        const nameClass = isTop
          ? "font-semibold text-stone-900 dark:text-stone-50"
          : "text-stone-700 dark:text-stone-300";
        return (
          <li
            key={p.name}
            className={`flex items-center justify-between gap-2 rounded ${row} ${
              isTop ? "bg-amber-100/80 dark:bg-amber-400/15" : ""
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {showRank && (
                <span className="w-4 shrink-0 text-right tabular-nums text-stone-400 dark:text-stone-500">
                  {i + 1}
                </span>
              )}
              {onPlayerClick ? (
                <button
                  type="button"
                  onClick={() => onPlayerClick(p.name)}
                  className={`truncate underline decoration-stone-300 decoration-dotted underline-offset-4 hover:text-stone-950 hover:decoration-stone-500 dark:decoration-stone-600 dark:hover:text-white ${nameClass}`}
                >
                  {p.name}
                </button>
              ) : (
                <span className={`truncate ${nameClass}`}>{p.name}</span>
              )}
            </span>
            <span className={`shrink-0 font-medium tabular-nums ${scoreColor(p.score)}`}>
              {formatScore(p.score)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

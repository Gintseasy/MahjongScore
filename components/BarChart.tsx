export type Bar = { name: string; value: number; label: string; detail: string };

type Props = {
  title: string;
  subtitle: string;
  bars: Bar[];
  /** 長條顏色；有負值時另外指定負值顏色，長條會往零線左邊延伸 */
  colorClass: string;
  negativeColorClass?: string;
};

/** 橫向長條圖：依傳入順序由上往下排列，數值直接標在右側 */
export function BarChart({ title, subtitle, bars, colorClass, negativeColorClass = colorClass }: Props) {
  const min = Math.min(0, ...bars.map((b) => b.value));
  const max = Math.max(0, ...bars.map((b) => b.value));
  const span = max - min || 1;
  const zero = ((0 - min) / span) * 100;

  return (
    <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <h3 className="font-semibold text-stone-900 dark:text-stone-50">{title}</h3>
      <p className="mt-0.5 text-xs tabular-nums text-stone-500 dark:text-stone-400">{subtitle}</p>
      {bars.length === 0 ? (
        <p className="py-10 text-center text-sm text-stone-500 dark:text-stone-400">這段期間沒有對局紀錄</p>
      ) : (
        <ol className="mt-3 flex flex-col">
          {bars.map((b, i) => {
            const width = (Math.abs(b.value) / span) * 100;
            const negative = b.value < 0;
            return (
              <li
                key={b.name}
                tabIndex={0}
                className="group relative grid grid-cols-[1.25rem_5rem_1fr_4rem] items-center gap-2 rounded text-sm hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-stone-500 dark:hover:bg-stone-800/50"
              >
                <span className="text-right tabular-nums text-stone-400 dark:text-stone-500">{i + 1}</span>
                <span className="truncate text-stone-800 dark:text-stone-200" title={b.name}>
                  {b.name}
                </span>
                <span className="relative h-9">
                  <span
                    className={`absolute top-2 h-5 ${negative ? `rounded-l ${negativeColorClass}` : `rounded-r ${colorClass}`} group-hover:brightness-110`}
                    style={{ left: `${negative ? zero - width : zero}%`, width: `${width}%` }}
                  />
                  <span
                    className="absolute inset-y-0 w-px bg-stone-300 dark:bg-stone-600"
                    style={{ left: `${zero}%` }}
                  />
                </span>
                <span className="text-right font-medium tabular-nums text-stone-800 dark:text-stone-200">{b.label}</span>
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs text-stone-300 shadow-lg group-hover:block group-focus-visible:block dark:bg-stone-100 dark:text-stone-600"
                >
                  <strong className="text-white dark:text-stone-900">{b.label}</strong> {b.name} · {b.detail}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

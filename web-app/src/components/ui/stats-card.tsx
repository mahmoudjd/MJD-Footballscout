import { cn } from "@/lib/cn"

/** v2 `.stats.card`: key figures in one white card, divided by hairlines. */
export function StatsCard({
  items,
  className,
  label,
}: {
  items: Array<{ label: string; value: string | number }>
  className?: string
  label?: string
}) {
  return (
    <dl
      aria-label={label}
      className={cn(
        "grid grid-cols-2 gap-y-4 rounded-xl border border-stone-200 bg-white p-[18px] sm:grid-cols-4 sm:p-[23px]",
        className,
      )}
    >
      {items.map((item, index) => (
        <div
          key={item.label}
          className={cn(
            "min-w-0 border-stone-200",
            index % 2 === 1 && "border-l pl-4 sm:pl-6",
            index > 0 && index % 2 === 0 && "sm:border-l sm:pl-6",
          )}
        >
          <dt className="text-xs text-stone-500">{item.label}</dt>
          <dd
            className="font-display mt-1 truncate text-[23px] leading-[1.18] font-bold uppercase tabular-nums"
            title={String(item.value)}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

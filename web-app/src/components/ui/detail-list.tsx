import type { ReactNode } from "react"
import { cn } from "@/lib/cn"

export interface DetailItem {
  label: ReactNode
  value: ReactNode
  key?: string
}

/** Label/value rows separated by hairlines (v2 `.list`). */
export function DetailList({ items, className }: { items: DetailItem[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-stone-200", className)}>
      {items.map((item, index) => (
        <div
          key={item.key ?? index}
          className="flex items-baseline justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
        >
          <dt className="shrink-0 text-sm text-stone-500">{item.label}</dt>
          <dd className="min-w-0 text-right text-sm font-semibold break-words text-emerald-950">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Card section with the v2 title row. */
export function CardSection({
  title,
  action,
  children,
  className,
}: {
  title: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-xl border border-stone-200 bg-white p-[18px] sm:p-[23px]",
        className,
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[26px] lg:text-[32px]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

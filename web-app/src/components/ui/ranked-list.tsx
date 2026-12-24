import { cn } from "@/lib/cn"
import { Text } from "@/components/ui/text"

interface RankedListItem {
  key: string
  label: string
  value: string | number
}

interface RankedListProps {
  title: string
  items: RankedListItem[]
  emptyText: string
  className?: string
}

/** Label/count list with hairline rows (docs/web-design-v2 `.list`). */
export function RankedList({ title, items, emptyText, className }: RankedListProps) {
  return (
    <div className={className}>
      <Text as="h3" variant="overline" tone="muted">
        {title}
      </Text>
      <ul className="mt-2">
        {items.length > 0 ? (
          items.map((entry) => (
            <li
              key={entry.key}
              className="flex items-center justify-between gap-3 border-b border-stone-200 py-2.5 text-sm last:border-b-0"
            >
              <span className="truncate font-medium text-emerald-950">{entry.label}</span>
              <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600 tabular-nums">
                {entry.value}
              </span>
            </li>
          ))
        ) : (
          <li className={cn("py-2.5 text-sm text-stone-500")}>{emptyText}</li>
        )}
      </ul>
    </div>
  )
}

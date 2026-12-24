import { ReactNode } from "react"
import type { OutlineIcons } from "@/components/icons/outline-icons"
import { cn } from "@/lib/cn"
import { Text } from "@/components/ui/text"

interface SectionHeaderProps {
  title: string
  description?: string
  right?: ReactNode
  className?: string
  icon?: keyof typeof OutlineIcons
  badge?: string
  tone?: "default" | "glass"
  level?: "h1" | "h2"
}

/** docs/web-design-v2 `.heading`: a plain title row, no card and no icon tile.
 *  `icon` is kept for API compatibility and intentionally not rendered. */
export function SectionHeader({
  title,
  description,
  right,
  className,
  badge,
  tone = "default",
  level = "h1",
}: SectionHeaderProps) {
  const glass = tone === "glass"

  return (
    <header className={cn("pb-1", className)}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <Text
              as={level}
              variant={level === "h1" ? "h1" : "h2"}
              className={glass ? "text-white" : "text-emerald-950"}
            >
              {title}
            </Text>
            {badge ? (
              <span
                className={cn(
                  "inline-flex rounded-md px-2 py-1 text-xs font-bold tabular-nums",
                  glass ? "bg-white/20 text-white" : "bg-lime-100 text-emerald-700",
                )}
              >
                {badge}
              </span>
            ) : null}
          </div>
          {description ? (
            <Text
              as="p"
              variant="body"
              className={cn("mt-2 max-w-3xl", glass ? "text-stone-100/90" : "text-stone-500")}
            >
              {description}
            </Text>
          ) : null}
        </div>
        {right ? (
          <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:self-end">{right}</div>
        ) : null}
      </div>
    </header>
  )
}

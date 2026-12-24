import type { ReactNode } from "react"
import { cn } from "@/lib/cn"
import { Text } from "@/components/ui/text"
import { OutlineIcons } from "@/components/icons/outline-icons"

interface StatusStateProps {
  title: string
  description?: string
  tone?: "error" | "empty"
  className?: string
  action?: ReactNode
}

const toneStyles: Record<NonNullable<StatusStateProps["tone"]>, string> = {
  error: "border-danger-border bg-danger-subtle text-danger-strong",
  empty: "border-stone-200 bg-white text-emerald-950",
}

const toneIconStyles: Record<NonNullable<StatusStateProps["tone"]>, string> = {
  error: "bg-danger-soft text-danger",
  empty: "bg-emerald-50 text-emerald-700",
}

export function StatusState({
  title,
  description,
  tone = "empty",
  className,
  action,
}: StatusStateProps) {
  const Icon = tone === "error" ? OutlineIcons.XMarkIcon : OutlineIcons.QuestionMarkCircleIcon

  return (
    <div
      className={cn("rounded-xl border p-4 sm:p-5", toneStyles[tone], className)}
      role={tone === "error" ? "alert" : "status"}
      aria-live="polite"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className={cn(
              "mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
              toneIconStyles[tone],
            )}
            aria-hidden
          >
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <Text
              as="p"
              variant="body"
              weight="semibold"
              tone="inherit"
              className="tracking-[0.01em]"
            >
              {title}
            </Text>
            {description ? (
              <Text as="p" variant="body" tone="inherit" className="mt-1 opacity-85">
                {description}
              </Text>
            ) : null}
          </div>
        </div>
        {action ? <div className="shrink-0 sm:ml-auto">{action}</div> : null}
      </div>
    </div>
  )
}

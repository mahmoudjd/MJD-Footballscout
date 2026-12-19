import { ReactNode } from "react"
import { cn } from "@/lib/cn"

interface PanelProps {
  children: ReactNode
  className?: string
  tone?: "default" | "glass" | "soft"
  spacing?: "default" | "compact" | "none"
}

const toneClasses: Record<NonNullable<PanelProps["tone"]>, string> = {
  default: "bg-white border border-stone-200",
  glass: "bg-white/14 border border-white/30 text-white backdrop-blur-sm",
  soft: "bg-emerald-50 border border-transparent",
}

const spacingClasses: Record<NonNullable<PanelProps["spacing"]>, string> = {
  default: "p-4 sm:p-[18px] lg:p-[23px]",
  compact: "p-3.5 sm:p-4",
  none: "p-0",
}

/** Cards use a single radius across the app — see docs/web-design-v2. */
const panelRadiusClassName = "min-w-0 rounded-xl"

export function Panel({ children, className, tone = "default", spacing = "default" }: PanelProps) {
  return (
    <section
      className={cn(panelRadiusClassName, spacingClasses[spacing], toneClasses[tone], className)}
    >
      {children}
    </section>
  )
}

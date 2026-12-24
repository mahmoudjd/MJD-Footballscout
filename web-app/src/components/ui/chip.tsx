import type { HTMLAttributes } from "react"
import { cn } from "@/lib/cn"

type ChipTone =
  "slate" | "cyan" | "emerald" | "amber" | "violet" | "rose" | "danger" | "success" | "neutral"

type ChipSize = "xs" | "sm"

interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: ChipTone
  size?: ChipSize
}

const toneClasses: Record<ChipTone, string> = {
  slate: "bg-stone-100 text-stone-600",
  cyan: "bg-sky-50 text-sky-700",
  emerald: "bg-lime-100 text-emerald-700",
  amber: "bg-amber-50 text-amber-800",
  violet: "bg-indigo-50 text-indigo-700",
  rose: "bg-rose-50 text-rose-700",
  danger: "bg-danger-soft text-danger",
  success: "bg-lime-100 text-emerald-700",
  neutral: "border-stone-200 bg-white text-stone-600",
}

const sizeClasses: Record<ChipSize, string> = {
  xs: "px-1.5 py-0.5 text-[11px]",
  sm: "px-2 py-1 text-xs",
}

export function chipVariants({ tone = "slate", size = "sm", className }: ChipProps) {
  return cn(
    "inline-flex items-center whitespace-nowrap rounded-md border border-transparent leading-[1.4] font-semibold tabular-nums",
    toneClasses[tone],
    sizeClasses[size],
    className,
  )
}

export function Chip({ tone = "slate", size = "sm", className, ...props }: ChipProps) {
  return <span className={chipVariants({ tone, size, className })} {...props} />
}

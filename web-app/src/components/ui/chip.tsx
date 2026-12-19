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
  slate: "bg-[#eef4f1] text-[#485550]",
  cyan: "bg-sky-50 text-sky-700",
  emerald: "bg-[#e3f6eb] text-[#00673e]",
  amber: "bg-amber-50 text-amber-800",
  violet: "bg-indigo-50 text-indigo-700",
  rose: "bg-rose-50 text-rose-700",
  danger: "bg-[#ffe8eb] text-[#b42230]",
  success: "bg-[#e3f6eb] text-[#00673e]",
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

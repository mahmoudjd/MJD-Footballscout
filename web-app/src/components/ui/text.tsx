import type { HTMLAttributes } from "react"
import { cn } from "@/lib/cn"

type TextVariant =
  "display" | "h1" | "h2" | "h3" | "title" | "body-lg" | "body" | "caption" | "overline" | "mono"

type TextTone =
  "default" | "muted" | "subtle" | "primary" | "success" | "danger" | "inverse" | "inherit"
type TextWeight = "regular" | "medium" | "semibold" | "bold" | "extrabold"
type TextAlign = "left" | "center" | "right"
type TextElement = "p" | "span" | "div" | "label" | "h1" | "h2" | "h3" | "h4" | "strong" | "small"

interface TextVariantsInput {
  variant?: TextVariant
  tone?: TextTone
  weight?: TextWeight
  align?: TextAlign
  className?: string
}

interface TextProps extends HTMLAttributes<HTMLElement>, TextVariantsInput {
  as?: TextElement
}

const variantClasses: Record<TextVariant, string> = {
  display:
    "font-display text-5xl font-bold uppercase leading-none tracking-[-0.016em] text-balance sm:text-6xl",
  h1: "font-display text-4xl font-bold uppercase leading-none tracking-[-0.016em] text-balance lg:text-5xl",
  h2: "font-display text-[26px] font-bold uppercase leading-none tracking-[-0.016em] text-balance lg:text-[32px]",
  h3: "text-lg font-bold leading-tight tracking-[-0.025em] text-balance",
  title: "text-lg font-semibold leading-tight text-balance",
  "body-lg": "text-base leading-relaxed",
  body: "text-sm leading-relaxed",
  caption: "text-xs leading-normal",
  overline: "text-[11px] font-semibold tracking-[0.14em] uppercase",
  mono: "font-mono text-sm",
}

const toneClasses: Record<TextTone, string> = {
  default: "text-emerald-950",
  muted: "text-stone-500",
  subtle: "text-stone-500",
  primary: "text-emerald-700",
  success: "text-emerald-700",
  danger: "text-red-700",
  inverse: "text-white",
  inherit: "text-current",
}

const weightClasses: Record<TextWeight, string> = {
  regular: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
  extrabold: "font-extrabold",
}

const alignClasses: Record<TextAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
}

export function textVariants({
  variant = "body",
  tone = "default",
  weight,
  align = "left",
  className,
}: TextVariantsInput) {
  return cn(
    variantClasses[variant],
    toneClasses[tone],
    alignClasses[align],
    weight ? weightClasses[weight] : "",
    className,
  )
}

export function Text({
  as: Component = "p",
  variant = "body",
  tone = "default",
  weight,
  align = "left",
  className,
  ...props
}: TextProps) {
  return (
    <Component className={textVariants({ variant, tone, weight, align, className })} {...props} />
  )
}

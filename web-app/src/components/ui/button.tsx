import { forwardRef, type ButtonHTMLAttributes } from "react"
import { cn } from "@/lib/cn"

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger"
type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon" | "icon-sm"

const baseClassName =
  "inline-flex touch-manipulation items-center justify-center gap-2 rounded-[9px] border border-transparent font-semibold leading-tight [-webkit-tap-highlight-color:transparent] transition-colors duration-150 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#3888fa] disabled:pointer-events-none disabled:opacity-50"

/* docs/web-design-v2 only has: .btn.dark (filled green), .btn (outlined white),
   .btn.red (red text), .btn.danger (filled red). secondary == primary there. */
const filledGreen = "bg-emerald-700 text-white hover:bg-emerald-800"

const variantClasses: Record<ButtonVariant, string> = {
  primary: filledGreen,
  secondary: filledGreen,
  outline: "border-stone-300 bg-white text-emerald-950 hover:bg-emerald-50",
  ghost: "text-stone-500 hover:bg-emerald-50 hover:text-emerald-950",
  danger: "bg-[#bd2032] text-white hover:bg-[#941526]",
}

const sizeClasses: Record<ButtonSize, string> = {
  xs: "min-h-8 px-3 py-1.5 text-xs",
  sm: "min-h-10 px-3.5 py-2 text-[13px]",
  md: "min-h-[42px] px-4 py-2.5 text-sm",
  lg: "min-h-11 px-5 py-3 text-sm sm:text-base",
  icon: "h-10 w-10 rounded-lg p-0",
  "icon-sm": "h-9 w-9 rounded-lg p-0",
}

interface ButtonVariantProps {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonVariantProps {}

export function buttonVariants({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: ButtonVariantProps & { className?: string }) {
  return cn(
    baseClassName,
    variantClasses[variant],
    sizeClasses[size],
    fullWidth && "w-full",
    className,
  )
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = "primary", size = "md", fullWidth = false, type = "button", ...props },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        className={buttonVariants({ variant, size, fullWidth, className })}
        {...props}
      />
    )
  },
)

Button.displayName = "Button"

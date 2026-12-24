import { forwardRef, type TextareaHTMLAttributes } from "react"
import { cn } from "@/lib/cn"

type TextareaSize = "sm" | "md"

interface TextareaVariantProps {
  textareaSize?: TextareaSize
}

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, TextareaVariantProps {}

const baseClassName =
  "w-full resize-y rounded-[9px] border border-stone-300 bg-white text-base sm:text-sm leading-6 text-emerald-950 transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-stone-500 hover:border-stone-400 focus-visible:border-emerald-600 focus-visible:ring-3 focus-visible:ring-emerald-600/15 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500 disabled:opacity-70 aria-invalid:border-red-400 aria-invalid:ring-3 aria-invalid:ring-red-100"

const sizeClasses: Record<TextareaSize, string> = {
  sm: "min-h-24 px-3 py-2.5",
  md: "min-h-32 p-3.5",
}

export function textareaVariants({
  textareaSize = "sm",
  className,
}: TextareaVariantProps & { className?: string }) {
  return cn(baseClassName, sizeClasses[textareaSize], className)
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ textareaSize = "sm", className, ...props }, ref) => {
    return (
      <textarea ref={ref} className={textareaVariants({ textareaSize, className })} {...props} />
    )
  },
)

Textarea.displayName = "Textarea"

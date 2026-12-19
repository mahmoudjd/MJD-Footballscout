import type { ComponentType, ReactNode, SVGProps } from "react"
import { cn } from "@/lib/cn"

interface PageStateProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>
  title: string
  description?: ReactNode
  action?: ReactNode
  tone?: "default" | "error"
  /** Heading level: h1 for whole-page states, h2 when the page already has an h1. */
  level?: "h1" | "h2"
  className?: string
}

/** v2 `.state.card`: centered icon, title, text and one action for whole-page states. */
export function PageState({
  icon: Icon,
  title,
  description,
  action,
  tone = "default",
  level = "h1",
  className,
}: PageStateProps) {
  const Heading = level
  return (
    <section
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "mx-auto my-[8vh] grid w-full max-w-[690px] justify-items-center gap-[18px] rounded-xl border border-stone-200 bg-white px-5 py-[70px] text-center",
        className,
      )}
    >
      <Icon
        className={cn("h-14 w-14", tone === "error" ? "text-[#b42230]" : "text-emerald-600")}
        aria-hidden="true"
      />
      <Heading className="text-4xl lg:text-5xl">{title}</Heading>
      {description ? <p className="max-w-md text-stone-500">{description}</p> : null}
      {action}
    </section>
  )
}

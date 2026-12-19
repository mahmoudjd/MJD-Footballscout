import { cn } from "@/lib/cn"
import { Text } from "@/components/ui/text"

interface StatTileProps {
  label: string
  value: string | number
  className?: string
  tone?: "default" | "glass"
}

export function StatTile({ label, value, className, tone = "default" }: StatTileProps) {
  const toneClasses = {
    default: {
      container: "border-transparent bg-[#f2f7f4]",
      label: "text-stone-500",
      value: "text-emerald-950",
    },
    glass: {
      container: "border-white/30 bg-white/12 text-white backdrop-blur-md",
      label: "text-stone-200",
      value: "text-lime-100",
    },
  }[tone]

  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        toneClasses.container,
        className,
      )}
    >
      <Text as="p" variant="overline" className={toneClasses.label}>
        {label}
      </Text>
      <Text
        as="p"
        variant="h2"
        className={cn("mt-2 tabular-nums", toneClasses.value)}
      >
        {value}
      </Text>
    </div>
  )
}

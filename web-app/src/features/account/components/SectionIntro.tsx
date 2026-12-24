import { Text } from "@/components/ui/text"

export function SectionIntro({
  title,
  description,
  tone = "default",
}: {
  title: string
  description: string
  tone?: "default" | "danger"
}) {
  const danger = tone === "danger"
  return (
    <div className="min-w-0">
      <Text as="h2" variant="h2" className={danger ? "text-danger-strong" : undefined}>
        {title}
      </Text>
      <Text as="p" variant="body" tone="muted" className="mt-2 max-w-2xl">
        {description}
      </Text>
    </div>
  )
}

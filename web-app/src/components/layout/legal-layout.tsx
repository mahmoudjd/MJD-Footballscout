import { ReactNode } from "react"
import { LEGAL } from "@/lib/legal"
import { PageContainer } from "@/components/ui/page-container"
import { LegalTabs } from "@/components/layout/legal-tabs"

// Shared wrapper for the static legal pages (v2 `.legal.card`). The root layout already
// renders <main>, so this is a plain container.
export function LegalLayout({
  title,
  intro,
  children,
}: {
  title: string
  intro?: string
  children: ReactNode
}) {
  const updated = new Date(LEGAL.effectiveDate).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })

  return (
    <PageContainer size="wide" className="space-y-[26px]">
      <LegalTabs />

      <article
        lang="en"
        className="mx-auto max-w-[800px] rounded-xl border border-stone-200 bg-white p-[clamp(20px,4vw,60px)] text-base leading-[1.7] [overflow-wrap:anywhere]"
      >
        <header>
          <h1 className="text-4xl lg:text-5xl">{title}</h1>
          <p className="mt-3 text-sm text-stone-500">Last updated: {updated}</p>
          {intro ? <p className="mt-4 text-[#39455a]">{intro}</p> : null}
        </header>

        <div
          className={[
            "mt-6 text-[#39455a]",
            "[&_p]:mt-4",
            "[&_h2]:mt-[1.7em] [&_h2]:mb-[0.6em] [&_h2]:text-emerald-950",
            "[&_h3]:mt-4 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-emerald-950",
            "[&_a]:font-semibold [&_a]:text-emerald-700 [&_a]:underline hover:[&_a]:text-emerald-800",
            "[&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2.5 [&_ul]:pl-6",
            "[&_strong]:font-semibold [&_strong]:text-emerald-950",
          ].join(" ")}
        >
          {children}
        </div>

        <p className="mt-10 border-t border-stone-200 pt-6 text-sm text-stone-500">
          Questions? Contact{" "}
          <a
            href={`mailto:${LEGAL.contactEmail}`}
            className="font-semibold text-emerald-700 underline"
          >
            {LEGAL.contactEmail}
          </a>
          .
        </p>
      </article>
    </PageContainer>
  )
}

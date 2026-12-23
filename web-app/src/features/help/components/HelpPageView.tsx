import Link from "next/link"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Chip } from "@/components/ui/chip"
import { PageContainer } from "@/components/ui/page-container"
import { Panel } from "@/components/ui/panel"
import { SectionHeader } from "@/components/ui/section-header"
import { Text } from "@/components/ui/text"
import { faqGroups, helpSteps, releaseNotes } from "@/features/help/content/help-content"

const releaseDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})

const quickLinks = [
  {
    href: "#getting-started" as const,
    title: "Getting Started",
    description: "Learn the core scouting workflow.",
    icon: "RocketLaunchIcon" as const,
  },
  {
    href: "#faq" as const,
    title: "FAQ",
    description: "Find answers to common questions.",
    icon: "BookOpenIcon" as const,
  },
  {
    href: "#whats-new" as const,
    title: "What’s New",
    description: "Review features and product changes.",
    icon: "MegaphoneIcon" as const,
  },
]

export function HelpPageView() {
  return (
    <PageContainer className="space-y-6" size="wide">
      <SectionHeader
        title="Help center"
        description="Learn the scouting workflow, find quick answers and review the latest improvements."
        icon="QuestionMarkCircleIcon"
        level="h1"
      />

      <nav
        aria-label="Help topics"
        className="flex gap-[26px] overflow-x-auto border-b border-stone-200"
      >
        {quickLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="-mb-px inline-flex min-h-11 shrink-0 items-center border-b-[3px] border-transparent pt-3 pb-3 text-sm font-semibold whitespace-nowrap text-stone-500 hover:border-emerald-600 hover:text-emerald-700 focus-visible:outline-3 focus-visible:outline-[#3888fa]"
          >
            {item.title}
          </Link>
        ))}
      </nav>

      <section
        id="getting-started"
        className="scroll-mt-28 space-y-4"
        aria-labelledby="getting-started-title"
      >
        <div>
          <Text
            as="h2"
            id="getting-started-title"
            variant="h2"
            weight="extrabold"
            className="text-pretty text-emerald-950"
          >
            Getting Started
          </Text>
          <Text as="p" className="mt-1 max-w-3xl text-pretty text-stone-500">
            Move from discovery to a structured shortlist in 4 simple steps.
          </Text>
        </div>

        <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {helpSteps.map((step, index) => (
            <li key={step.title} className="min-w-0">
              <Panel className="flex h-full flex-col">
                <Text as="p" variant="overline" tone="muted">
                  Step {index + 1}
                </Text>
                <Text as="h3" variant="h3" className="mt-3 text-pretty">
                  {step.title}
                </Text>
                <Text as="p" className="mt-2 flex-1 text-pretty text-stone-500">
                  {step.description}
                </Text>
                <Link
                  href={step.href}
                  className="mt-5 inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-emerald-700 hover:text-emerald-800 focus-visible:outline-3 focus-visible:outline-[#3888fa]"
                >
                  {step.action}
                  <OutlineIcons.ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Panel>
            </li>
          ))}
        </ol>
      </section>

      <section id="faq" className="scroll-mt-28 space-y-4" aria-labelledby="faq-title">
        <div>
          <Text
            as="h2"
            id="faq-title"
            variant="h2"
            weight="extrabold"
            className="text-pretty text-emerald-950"
          >
            Frequently Asked Questions
          </Text>
          <Text as="p" className="mt-1 max-w-3xl text-pretty text-stone-500">
            Practical answers for player data, scouting workflows and account security.
          </Text>
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-3">
          {faqGroups.map((group) => (
            <Panel key={group.title} className="space-y-4" spacing="compact">
              <div className="px-1">
                <Text
                  as="h3"
                  variant="title"
                  weight="bold"
                  className="text-pretty text-emerald-950"
                >
                  {group.title}
                </Text>
                <Text as="p" variant="caption" className="mt-1 text-pretty text-stone-500">
                  {group.description}
                </Text>
              </div>

              <div>
                {group.items.map((item) => (
                  <details
                    key={item.id}
                    id={item.id}
                    className="group scroll-mt-28 border-b border-stone-200 last:border-0"
                  >
                    <summary className="flex min-h-12 cursor-pointer touch-manipulation list-none items-center justify-between gap-3 py-3 font-semibold text-emerald-950 hover:text-emerald-700 focus-visible:outline-3 focus-visible:outline-[#3888fa] [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 text-pretty">{item.question}</span>
                      <OutlineIcons.ChevronDownIcon
                        className="h-4 w-4 shrink-0 text-emerald-700 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="pb-4">
                      <Text as="p" className="text-pretty text-stone-600">
                        {item.answer}
                      </Text>
                      {item.tips?.length ? (
                        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-stone-500">
                          {item.tips.map((tip) => (
                            <li key={tip}>{tip}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </details>
                ))}
              </div>
            </Panel>
          ))}
        </div>
      </section>

      <section id="whats-new" className="scroll-mt-28 space-y-4" aria-labelledby="whats-new-title">
        <div>
          <Text
            as="h2"
            id="whats-new-title"
            variant="h2"
            weight="extrabold"
            className="text-pretty text-emerald-950"
          >
            What’s New
          </Text>
          <Text as="p" className="mt-1 max-w-3xl text-pretty text-stone-500">
            A transparent record of new features and meaningful product improvements.
          </Text>
        </div>

        <div className="space-y-3">
          {releaseNotes.map((release) => {
            const releaseDate = new Date(`${release.date}T00:00:00.000Z`)
            return (
              <Panel
                key={release.version}
                tone={release.featured ? "soft" : "default"}
                className="overflow-hidden"
              >
                <article className="grid gap-4 md:grid-cols-[10rem_minmax(0,1fr)]">
                  <div className="flex items-start justify-between gap-3 md:block">
                    <div>
                      <Chip tone={release.featured ? "success" : "neutral"}>
                        v{release.version}
                      </Chip>
                      <time
                        dateTime={release.date}
                        className="mt-2 block text-sm font-semibold text-stone-500 tabular-nums"
                      >
                        {releaseDateFormatter.format(releaseDate)}
                      </time>
                    </div>
                    {release.featured ? <Chip tone="amber">Latest</Chip> : null}
                  </div>
                  <div className="min-w-0">
                    <Text
                      as="h3"
                      variant="title"
                      weight="bold"
                      className="text-pretty text-emerald-950"
                    >
                      {release.title}
                    </Text>
                    <Text as="p" className="mt-1 text-pretty text-stone-500">
                      {release.summary}
                    </Text>
                    <ul className="mt-3 grid gap-2 text-sm text-stone-600 sm:grid-cols-2">
                      {release.highlights.map((highlight) => (
                        <li key={highlight} className="flex min-w-0 items-start gap-2">
                          <span
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600"
                            aria-hidden="true"
                          />
                          <span className="text-pretty">{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              </Panel>
            )
          })}
        </div>
      </section>
    </PageContainer>
  )
}

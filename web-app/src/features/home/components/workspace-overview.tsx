"use client"

import type { Route } from "next"
import Link from "next/link"
import type { ReactNode } from "react"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Panel } from "@/components/ui/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { Text } from "@/components/ui/text"
import { useWatchlistsQuery } from "@/features/watchlists/hooks/useWatchlistsQuery"
import { getPipelineMetrics } from "@/features/recruitment/pipeline-metrics"
import { useRecruitmentCandidates } from "@/features/recruitment/hooks/useRecruitmentPipeline"

function OverviewCard({
  title,
  href,
  isLoading,
  isError,
  emptyText,
  emptyAction,
  children,
}: {
  title: string
  href: Route
  isLoading: boolean
  isError: boolean
  emptyText: string
  emptyAction: string
  children: ReactNode[]
}) {
  return (
    <Panel>
      <div className="mb-3 flex items-center justify-between gap-3">
        <Text as="h2" variant="h2">
          {title}
        </Text>
        <Link
          href={href}
          className="inline-flex min-h-[30px] items-center gap-1.5 text-[13px] font-semibold text-emerald-700 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-[#3888fa]"
        >
          Open
          <OutlineIcons.ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      {isLoading ? (
        <div className="space-y-2" aria-hidden="true">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : isError ? (
        <Text tone="muted">{title} unavailable.</Text>
      ) : children.length > 0 ? (
        <ul>{children}</ul>
      ) : (
        <div className="py-4">
          <Text tone="muted">{emptyText}</Text>
          <Link
            href={href}
            className="mt-2 inline-block text-sm font-semibold text-emerald-700 hover:underline"
          >
            {emptyAction}
          </Link>
        </div>
      )}
    </Panel>
  )
}

const rowClassName =
  "flex min-h-14 items-center justify-between gap-3 rounded-[9px] px-3 py-2 transition-colors hover:bg-emerald-50 focus-visible:outline-3 focus-visible:outline-[#3888fa]"

/** Signed-in shortcuts into the user's own lists and recruitment pipeline (docs/web-design-v2 `index.html` `.two`). */
export function WorkspaceOverview() {
  const watchlists = useWatchlistsQuery()
  const pipeline = useRecruitmentCandidates()
  const { active, decisionReady, critical, dueSoon } = getPipelineMetrics(pipeline.data ?? [])
  const metrics = active
    ? [
        ["Active pipeline", active],
        ["Decision ready", decisionReady],
        ["Critical priority", critical],
        ["Due or overdue", dueSoon],
      ]
    : []
  return (
    <div className="grid grid-cols-1 gap-[26px] md:grid-cols-2">
      <OverviewCard
        title="Watchlists"
        href="/watchlists"
        isLoading={watchlists.isLoading}
        isError={watchlists.isError}
        emptyText="No watchlists yet."
        emptyAction="Create a watchlist"
      >
        {(watchlists.data ?? []).slice(0, 4).map((list) => (
          <li key={list._id} className="border-b border-stone-200 last:border-b-0">
            <Link
              href={{ pathname: "/watchlists", query: { list: list._id } }}
              className={rowClassName}
            >
              <span className="min-w-0">
                <b className="block truncate font-semibold text-emerald-950">{list.name}</b>
                <small className="block text-[13px] text-stone-500">
                  {list.playerCount ?? list.playerIds.length}{" "}
                  {(list.playerCount ?? list.playerIds.length) === 1 ? "player" : "players"}
                </small>
              </span>
              <OutlineIcons.ChevronRightIcon
                className="h-4 w-4 shrink-0 text-stone-400"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </OverviewCard>
      <OverviewCard
        title="Recruitment"
        href="/recruitment"
        isLoading={pipeline.isLoading}
        isError={pipeline.isError}
        emptyText="No active candidates."
        emptyAction="Add a candidate"
      >
        {metrics.map(([label, count]) => (
          <li
            key={label}
            className="flex min-h-14 items-center justify-between gap-3 border-b border-stone-200 px-3 text-sm last:border-b-0"
          >
            <span>{label}</span>
            <b className="font-display text-2xl text-emerald-950">{count}</b>
          </li>
        ))}
      </OverviewCard>
    </div>
  )
}

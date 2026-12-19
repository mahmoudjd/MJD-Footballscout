"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Panel } from "@/components/ui/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { Text } from "@/components/ui/text"
import { useWatchlistsQuery } from "@/features/watchlists/hooks/useWatchlistsQuery"
import { useShadowTeamsQuery } from "@/features/shadow-team/hooks/useShadowTeams"

function OverviewCard({
  title,
  href,
  isLoading,
  emptyText,
  emptyAction,
  children,
}: {
  title: string
  href: string
  isLoading: boolean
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

/** Signed-in shortcuts into the user's own lists and squads (docs/web-design-v2 `index.html` `.two`). */
export function WorkspaceOverview() {
  const watchlists = useWatchlistsQuery()
  const squads = useShadowTeamsQuery()

  return (
    <div className="grid gap-[26px] md:grid-cols-2">
      <OverviewCard
        title="Watchlists"
        href="/watchlists"
        isLoading={watchlists.isLoading}
        emptyText="No watchlists yet."
        emptyAction="Create a watchlist"
      >
        {(watchlists.data ?? []).slice(0, 4).map((list) => (
          <li key={list._id} className="border-b border-stone-200 last:border-b-0">
            <Link href="/watchlists" className={rowClassName}>
              <span className="min-w-0">
                <b className="block truncate font-semibold text-emerald-950">{list.name}</b>
                <small className="block text-[13px] text-stone-500">
                  {list.playerCount ?? list.playerIds.length} players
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
        title="My squads"
        href="/shadow-team"
        isLoading={squads.isLoading}
        emptyText="No squads yet."
        emptyAction="Build a squad"
      >
        {(squads.data ?? []).slice(0, 4).map((team) => (
          <li key={team._id} className="border-b border-stone-200 last:border-b-0">
            <Link href="/shadow-team" className={rowClassName}>
              <span className="min-w-0">
                <b className="block truncate font-semibold text-emerald-950">{team.name}</b>
                <small className="block text-[13px] text-stone-500">
                  {team.formation} · {team.filledSlots} of 11 positions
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
    </div>
  )
}

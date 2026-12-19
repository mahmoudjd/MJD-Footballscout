"use client"

import { usePlayerStatsQuery } from "@/features/players/hooks/usePlayerStatsQuery"
import { usePlayerHighlightsQuery } from "@/features/players/hooks/usePlayerHighlightsQuery"
import { Panel } from "@/components/ui/panel"
import { StatusState } from "@/components/ui/status-state"
import { RankedList } from "@/components/ui/ranked-list"
import { HomeInsightsSkeleton } from "@/components/ui/skeleton"
import { SquadPreview } from "./squad-preview"
import { PlayerRankings } from "@/features/home/components/player-rankings"

/** Database figures, rankings and distributions from the live API (docs/web-design-v2 `.stats`). */
export function HomeStats({ signedIn }: { signedIn: boolean }) {
  const statsQuery = usePlayerStatsQuery()
  const highlightsQuery = usePlayerHighlightsQuery()

  if (statsQuery.isLoading || highlightsQuery.isLoading) {
    return (
      <Panel>
        <HomeInsightsSkeleton />
      </Panel>
    )
  }

  if (statsQuery.isError || highlightsQuery.isError || !statsQuery.data || !highlightsQuery.data) {
    return (
      <StatusState
        tone="error"
        title="Insights unavailable"
        description="The player database is not reachable right now."
        action={undefined}
      />
    )
  }

  const stats = statsQuery.data
  const figures = [
    { label: "Total players", value: stats.totalPlayers.toLocaleString() },
    { label: "Average age", value: stats.averageAge },
    { label: "Average ELO", value: stats.averageElo },
  ]

  const ranking = <PlayerRankings highlights={highlightsQuery.data} />
  return (
    <div className="space-y-[26px]">
      {signedIn ? (
        <div className="grid grid-cols-1 gap-[26px] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {ranking}
          <SquadPreview />
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-x-8 gap-y-4 rounded-xl bg-[#f2f7f4] px-[26px] py-[22px] sm:grid-cols-3">
        {figures.map((figure) => (
          <div key={figure.label}>
            <small className="block text-[13px] text-stone-500">{figure.label}</small>
            <strong className="font-display mt-1 block text-[40px] leading-none font-bold tracking-[-0.016em] text-emerald-950 tabular-nums">
              {figure.value}
            </strong>
          </div>
        ))}
      </div>

      <div
        className={
          signedIn ? "" : "grid grid-cols-1 gap-[26px] lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
        }
      >
        {!signedIn ? ranking : null}
        <Panel className={signedIn ? "grid grid-cols-1 gap-6 sm:grid-cols-2" : "space-y-6"}>
          <RankedList
            title="Top positions"
            emptyText="No position data available."
            items={stats.positions.slice(0, 5).map((entry) => ({
              key: entry.position,
              label: entry.position,
              value: entry.count,
            }))}
          />
          <RankedList
            title="Top countries"
            emptyText="No country data available."
            items={stats.topCountries.slice(0, 5).map((entry) => ({
              key: entry.country,
              label: entry.country,
              value: entry.count,
            }))}
          />
          {stats.latestUpdate ? (
            <p className="text-xs text-stone-500">
              Last sync {new Date(stats.latestUpdate).toLocaleString()}
            </p>
          ) : null}
        </Panel>
      </div>
    </div>
  )
}

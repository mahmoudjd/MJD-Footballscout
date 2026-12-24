"use client"

import Link from "next/link"
import { useSession } from "next-auth/react"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Panel } from "@/components/ui/panel"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Text } from "@/components/ui/text"
import PlayersTable from "@/features/players/components/PlayersTable"
import type { PlayerHighlightsType } from "@/lib/types/player"

const rankings = [
  { key: "topEloPlayers", label: "Top ELO" },
  { key: "youngTalents", label: "Young talents" },
  { key: "marketLeaders", label: "Market leaders" },
] as const

/** docs/web-design-v2 `index.html` / `guest.html` ranking card. */
export function PlayerRankings({ highlights }: { highlights: PlayerHighlightsType }) {
  const { status } = useSession()
  const isLoggedIn = status === "authenticated"

  return (
    <Panel>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Text as="h2" variant="h2">
          Player rankings
        </Text>
        <Link
          href="/players"
          className="inline-flex min-h-[30px] items-center gap-1.5 text-[13px] font-semibold text-emerald-700 underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-[#3888fa]"
        >
          View all
          <OutlineIcons.ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <Tabs defaultValue={rankings[0].key}>
        <TabsList aria-label="Ranking">
          {rankings.map((ranking) => (
            <TabsTrigger key={ranking.key} value={ranking.key}>
              {ranking.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {rankings.map((ranking) => (
          <TabsContent key={ranking.key} value={ranking.key} className="-mx-2 sm:-mx-3">
            {highlights[ranking.key].length > 0 ? (
              <PlayersTable
                players={highlights[ranking.key]}
                isLoggedIn={isLoggedIn}
                ranked
                label={ranking.label}
              />
            ) : (
              <Text tone="subtle" className="px-3 py-6">
                No players in this ranking yet.
              </Text>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </Panel>
  )
}

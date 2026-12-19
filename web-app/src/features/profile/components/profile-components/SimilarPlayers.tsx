"use client"

import { Button } from "@/components/ui/button"
import { CardSection } from "@/components/ui/detail-list"
import { StatusState } from "@/components/ui/status-state"
import PlayersTable from "@/features/players/components/PlayersTable"
import { useSimilarPlayersQuery } from "@/features/players/hooks/useSimilarPlayersQuery"

export default function SimilarPlayers({ playerId }: { playerId: string }) {
  const { data, isLoading, isError, refetch, isFetching } = useSimilarPlayersQuery(playerId)

  if (isLoading) {
    return (
      <StatusState
        tone="loading"
        title="Finding similar players…"
        description="Comparing position, age, ELO, market value and player profile."
      />
    )
  }

  if (isError) {
    return (
      <div className="space-y-4">
        <StatusState
          tone="error"
          title="Similar players could not be loaded"
          description="Check the connection and try the comparison again."
        />
        <Button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          variant="outline"
        >
          {isFetching ? "Retrying…" : "Try again"}
        </Button>
      </div>
    )
  }

  const items = data?.items ?? []
  if (!items.length) {
    return (
      <StatusState
        tone="empty"
        title="No strong matches yet"
        description="Add more players or update the player data to improve the recommendations."
      />
    )
  }

  const matchById = new Map(items.map((item) => [item.player._id, item]))

  return (
    <CardSection title="Players with similar profiles">
      <div className="-mx-2 sm:-mx-3">
        <PlayersTable
          players={items.map((item) => item.player)}
          isLoggedIn
          label="Similar players"
          extraColumn={{
            header: "Match",
            render: (player) => {
              const match = matchById.get(player._id)
              if (!match) return "-"
              return (
                <span>
                  <span className="inline-flex rounded-[5px] bg-[#eef4f1] px-2 py-1 text-[13px] font-bold text-[#485550] tabular-nums">
                    {match.similarityScore}%
                  </span>
                  {match.reasons.length ? (
                    <span className="mt-1 hidden max-w-[16rem] text-xs font-normal whitespace-normal text-stone-500 @2xl:block">
                      {match.reasons.join(" · ")}
                    </span>
                  ) : null}
                </span>
              )
            },
          }}
        />
      </div>
    </CardSection>
  )
}

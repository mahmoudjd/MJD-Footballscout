"use client"

import { OfficialWebsite, officialWebsiteUrl } from "@/features/players/components/official-website"
import { useState } from "react"
import { RatingLabels, SearchDetails } from "@/features/players/components/player-performance"
import { PlayerPortrait } from "@/components/ui/player-portrait"
import { formatMarketValue } from "@/features/players/components/player-utils"
import type { SearchPlayerType } from "@/lib/types/player"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { useSavePlayerMutation } from "@/features/players/hooks/useSavePlayerMutation"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/lib/hooks/useToast"
import { Button } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import { queryKeys } from "@/lib/react-query/query-keys"

interface SearchPlayerCardProps {
  player: SearchPlayerType
}

export function SearchPlayerCard({ player }: SearchPlayerCardProps) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const toast = useToast()
  const [newId, setSavedPlayerId] = useState<string>()
  const savedPlayerId = player._id ?? newId
  const isSaved = !!savedPlayerId
  const website = officialWebsiteUrl(player.website)

  const {
    mutate: savePlayer,
    isError,
    isPending: isSaving,
  } = useSavePlayerMutation({
    onSuccess: (savedPlayer) => {
      setSavedPlayerId(savedPlayer._id)
      void queryClient.invalidateQueries({ queryKey: queryKeys.players.all })
      toast.success(`${savedPlayer.name} saved successfully!`)
    },
    onError: () => {
      toast.error("Failed to save player!")
    },
  })

  function toProfile() {
    if (!savedPlayerId) return
    router.push(`/players/${savedPlayerId}`)
  }

  return (
    <div className="px-4 py-3 transition-colors hover:bg-stone-50 sm:px-[18px]">
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 justify-center">
          <PlayerPortrait
            image={player.image}
            name={player.name}
            sizes="48px"
            className="h-12 rounded-lg"
          />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-emerald-950">
            {player.name}
            {player.number ? (
              <span className="ml-2 text-[13px] font-medium text-stone-500">#{player.number}</span>
            ) : null}
            {player.legend ? (
              <Chip tone="amber" size="xs" className="ml-2">
                Legend
              </Chip>
            ) : null}
          </p>
          <p className="truncate text-[13px] text-stone-500">
            {[player.currentClub, player.country, player.age ? `${player.age} years` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {player.transfermarktId ? (
            <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-xs text-stone-500">
              <span>
                {player.legend ? "Wikidata" : "Transfermarkt"}
                {player.transfermarktLastSeason ? " · " + player.transfermarktLastSeason : ""}
              </span>
              {player.position ? <span>{player.position}</span> : null}
              {player.value ? (
                <b className="font-semibold text-emerald-700">
                  {formatMarketValue(player.value, player.currency)}
                </b>
              ) : null}
            </p>
          ) : null}
          {!player.transfermarktId && (player.sportsDbId || !player._id) && (
            <p className="mt-1 text-xs text-stone-600">
              {[player.sportsDbId ? "TheSportsDB" : "Online source", player.position, player.born]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          <RatingLabels player={player} />
          {website && (
            <p className="mt-1 text-xs">
              <OfficialWebsite url={website} name={player.name} />
            </p>
          )}
          {isError ? (
            <p role="alert" className="mt-1 text-xs text-red-700">
              Could not save this player. Try again.
            </p>
          ) : null}
        </div>

        {isSaved ? (
          <Button onClick={toProfile} variant="outline" size="sm" className="shrink-0">
            <OutlineIcons.EyeIcon className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Show profile</span>
            <span className="sr-only sm:hidden">Show profile of {player.name}</span>
          </Button>
        ) : (
          <Button
            onClick={() => savePlayer({ player })}
            disabled={isSaving}
            variant="primary"
            size="sm"
            className="shrink-0"
          >
            <OutlineIcons.BookmarkIcon className="hidden h-4 w-4 sm:inline" aria-hidden="true" />
            <span>{isSaving ? "Saving…" : "Save"}</span>
            <span className="sr-only"> {player.name}</span>
          </Button>
        )}
      </div>
      <SearchDetails player={player} />
    </div>
  )
}

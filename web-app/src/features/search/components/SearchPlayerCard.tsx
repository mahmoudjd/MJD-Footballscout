"use client"

import { useState } from "react"
import Image from "next/image"
import type { PlayerType } from "@/lib/types/type"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { useSavePlayerMutation } from "@/features/players/hooks/useSavePlayerMutation"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { useToast } from "@/lib/hooks/useToast"
import { Button } from "@/components/ui/button"
import { queryKeys } from "@/lib/react-query/query-keys"
import { getPlayerImageSrc } from "@/lib/player-image"

interface SearchPlayerCardProps {
  player: PlayerType
}

export function SearchPlayerCard({ player }: SearchPlayerCardProps) {
  const queryClient = useQueryClient()
  const router = useRouter()
  const toast = useToast()
  const [savedPlayerId, setSavedPlayerId] = useState<string | undefined>(player._id)
  const isSaved = !!savedPlayerId

  const {
    mutate: savePlayer,
    isError,
    error,
    isPending: isSaving,
  } = useSavePlayerMutation({
    onSuccess: (savedPlayer) => {
      setSavedPlayerId(savedPlayer._id)
      queryClient.refetchQueries({ queryKey: queryKeys.players.all })
      toast.success(`${savedPlayer.name} saved successfully!`)
    },
    onError: () => {
      toast.error("Failed to save player!")
    },
  })

  function handleAddToFavorites() {
    if (isSaved) {
      toast.info("Player already added to favorites!")
      queryClient.invalidateQueries({ queryKey: queryKeys.players.all })
      return
    }
    savePlayer({ player })
  }

  if (isError) {
    throw error
  }

  function toProfile() {
    if (!savedPlayerId) return
    router.push("/players/" + savedPlayerId)
  }

  return (
    <div className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#f7fbf9] sm:px-[18px]">
      <Image
        src={getPlayerImageSrc(player.image)}
        alt=""
        width={48}
        height={48}
        className="h-12 w-12 shrink-0 rounded-full bg-stone-100 object-cover"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-emerald-950">
          {player.name}
          {player.number ? (
            <span className="ml-2 text-[13px] font-medium text-stone-500">#{player.number}</span>
          ) : null}
        </p>
        <p className="truncate text-[13px] text-stone-500">
          {[player.currentClub, player.country, player.age ? `${player.age} years` : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      {isSaved ? (
        <Button onClick={toProfile} variant="outline" size="sm" className="shrink-0">
          <OutlineIcons.EyeIcon className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Show profile</span>
          <span className="sr-only sm:hidden">Show profile of {player.name}</span>
        </Button>
      ) : (
        <Button
          onClick={handleAddToFavorites}
          disabled={isSaving}
          variant="primary"
          size="sm"
          className="shrink-0"
        >
          <OutlineIcons.BookmarkIcon className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{isSaving ? "Saving…" : "Add to database"}</span>
          <span className="sr-only sm:hidden">Add {player.name} to database</span>
        </Button>
      )}
    </div>
  )
}

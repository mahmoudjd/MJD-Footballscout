"use client"

import { Skeleton } from "@/components/ui/skeleton"
import { useState } from "react"
import Link from "next/link"
import { useQueryClient } from "@tanstack/react-query"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAddPlayerToWatchlistMutation } from "@/features/watchlists/hooks/useAddPlayerToWatchlistMutation"
import { useWatchlistsQuery } from "@/features/watchlists/hooks/useWatchlistsQuery"
import { useToast } from "@/lib/hooks/useToast"
import { queryKeys } from "@/lib/react-query/query-keys"

export function AddToWatchlistMenu({
  playerId,
  compactLabel,
}: {
  playerId: string
  compactLabel?: string
}) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const { data: watchlists = [], isLoading, isError } = useWatchlistsQuery(open)
  const addPlayer = useAddPlayerToWatchlistMutation({
    onSuccess: async (watchlist) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.watchlists.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.watchlists.detail(watchlist._id) }),
      ])
      toast.success(`Added to ${watchlist.name}`)
    },
    onError: () => toast.error("The player could not be added to the watchlist."),
  })

  return (
    <DropdownMenu onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant={compactLabel ? "ghost" : "outline"}
          size={compactLabel ? "icon-sm" : undefined}
          aria-label={compactLabel ? `Add ${compactLabel} to watchlist` : undefined}
          className={compactLabel ? "bg-white/90 text-emerald-900" : undefined}
          disabled={addPlayer.isPending}
        >
          <OutlineIcons.BookmarkIcon className="h-4 w-4" aria-hidden="true" />
          {compactLabel ? null : "Watchlist"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Add to watchlist</DropdownMenuLabel>
        {isLoading ? (
          <DropdownMenuItem disabled>
            <span className="sr-only">Loading watchlists</span>
            <Skeleton className="h-4 w-32" />
          </DropdownMenuItem>
        ) : isError ? (
          <DropdownMenuItem disabled>Watchlists unavailable</DropdownMenuItem>
        ) : watchlists.length === 0 ? (
          <DropdownMenuItem asChild>
            <Link href="/watchlists">Create a watchlist</Link>
          </DropdownMenuItem>
        ) : (
          watchlists.map((watchlist) => {
            const isSaved = watchlist.playerIds.includes(playerId)
            return (
              <DropdownMenuItem
                key={watchlist._id}
                disabled={isSaved}
                onSelect={() => addPlayer.mutate({ watchlistId: watchlist._id, playerId })}
                className="justify-between gap-4"
              >
                <span className="truncate">{watchlist.name}</span>
                {isSaved ? <span className="text-xs text-stone-500">Saved</span> : null}
              </DropdownMenuItem>
            )
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

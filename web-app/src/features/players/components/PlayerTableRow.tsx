"use client"

import { memo, useCallback, type HTMLAttributes, type ReactNode } from "react"
import { PlayerPortrait } from "@/components/ui/player-portrait"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { cn } from "@/lib/cn"
import type { PlayerType } from "@/lib/types/player"
import { AddToWatchlistMenu } from "@/features/watchlists/components/add-to-watchlist-menu"
import {
  formatAge,
  formatElo,
  formatMarketValue,
  getPlayerDisplayName,
  getProtectedPlayerProfileHref,
  normalizePosition,
  toText,
} from "@/features/players/components/player-utils"

/** The fields a row needs; satisfied by full players and by highlight items. */
export type PlayerRowData = Pick<
  PlayerType,
  | "_id"
  | "name"
  | "image"
  | "currentClub"
  | "country"
  | "position"
  | "age"
  | "elo"
  | "value"
  | "currency"
> &
  Partial<Pick<PlayerType, "title">>

interface PlayerTableRowProps {
  player: PlayerRowData
  onRequestDelete?: (id: string) => void
  isLoggedIn: boolean
  isAdmin?: boolean
  rank?: number
  extra?: ReactNode
  wideExtra?: boolean
  dragProps?: HTMLAttributes<HTMLTableRowElement>
  isDropTarget?: boolean
}

const cell =
  "border-b border-stone-200 px-2 py-2.5 text-[13px] font-medium whitespace-nowrap sm:text-sm"

const PlayerTableRow = memo(
  ({
    player,
    onRequestDelete,
    isLoggedIn,
    isAdmin = false,
    rank,
    extra,
    wideExtra,
    dragProps,
    isDropTarget = false,
  }: PlayerTableRowProps) => {
    const onDelete = useCallback(() => {
      onRequestDelete?.(player._id)
    }, [onRequestDelete, player._id])

    const displayName = getPlayerDisplayName(player)
    const profileHref = getProtectedPlayerProfileHref(player._id, isLoggedIn)

    return (
      <tr
        {...dragProps}
        className={cn(
          "transition-colors hover:bg-[#f7fbf9]",
          dragProps && "cursor-grab active:cursor-grabbing",
          isDropTarget && "bg-emerald-50 outline-2 -outline-offset-2 outline-emerald-700",
        )}
      >
        {rank !== undefined ? (
          <td
            className={`${cell} hidden w-8 pl-3 text-[13px] text-stone-500 tabular-nums @2xl:table-cell`}
          >
            {rank}
          </td>
        ) : null}
        <td className={`${cell} ${rank !== undefined ? "" : "pl-3"}`}>
          <Link
            href={profileHref}
            className="grid max-w-[14rem] min-w-0 grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-1.5 rounded-lg focus-visible:outline-3 focus-visible:outline-[#3888fa] sm:max-w-[18rem] @[330px]:grid-cols-[2.25rem_minmax(0,1fr)] @[330px]:gap-2.5"
          >
            <PlayerPortrait
              image={player.image}
              name={displayName}
              sizes="36px"
              className="h-7 justify-self-center rounded-md text-xs @[330px]:h-9"
            />
            <span className="min-w-0">
              <b className="block truncate text-[13px] font-semibold text-emerald-950 sm:text-[15px]">
                {displayName}
              </b>
              <small className="block truncate text-xs font-normal text-stone-500 sm:text-[13px]">
                {wideExtra && (
                  <span className="font-semibold text-emerald-800 @[330px]:hidden">
                    ELO {formatElo(player.elo)} ·{" "}
                  </span>
                )}
                {toText(player.currentClub, "Free agent")}
              </small>
            </span>
          </Link>
        </td>
        <td className={`${cell} hidden max-w-36 truncate text-stone-500 @2xl:table-cell`}>
          {toText(player.country, "—")}
        </td>
        <td className={`${cell} hidden text-stone-500 @[490px]:table-cell`}>
          {normalizePosition(player.position)}
        </td>
        <td className={`${cell} hidden tabular-nums @[550px]:table-cell`}>
          {formatAge(player.age)}
        </td>
        <td className={wideExtra ? cell + " hidden @[330px]:table-cell" : cell}>
          <span className="inline-flex rounded-[5px] bg-[#e3f6eb] px-2 py-1 text-[13px] font-bold text-[#00673e] tabular-nums">
            {formatElo(player.elo)}
          </span>
        </td>
        {extra !== undefined ? <td className={cell}>{extra}</td> : null}
        <td className={`${cell} hidden tabular-nums @2xl:table-cell`}>
          {formatMarketValue(player.value, player.currency)}
        </td>
        {extra === undefined || (isAdmin && onRequestDelete) ? (
          <td className={`${cell} pr-2 text-right`}>
            <div className="inline-flex items-center justify-end">
              {isLoggedIn ? (
                <AddToWatchlistMenu playerId={player._id} compactLabel={displayName} />
              ) : (
                <Link
                  href={profileHref}
                  aria-label={`Open ${displayName}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-emerald-50 hover:text-emerald-950 focus-visible:outline-3 focus-visible:outline-[#3888fa]"
                >
                  <OutlineIcons.ChevronRightIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                </Link>
              )}
              {isAdmin && onRequestDelete ? (
                <Button
                  onClick={onDelete}
                  title={`Delete ${displayName}`}
                  variant="ghost"
                  size="icon-sm"
                  className="text-[#b42230] hover:bg-[#ffe8eb] hover:text-[#b42230]"
                  aria-label={`Delete ${displayName}`}
                >
                  <OutlineIcons.TrashIcon className="h-[18px] w-[18px]" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </td>
        ) : null}
      </tr>
    )
  },
)

PlayerTableRow.displayName = "PlayerTableRow"

export default PlayerTableRow

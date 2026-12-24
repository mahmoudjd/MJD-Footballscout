"use client"

import { memo, useState, type ReactNode } from "react"
import PlayerTableRow, { type PlayerRowData } from "./PlayerTableRow"
import { Text } from "@/components/ui/text"

interface PlayersTableProps {
  players: PlayerRowData[]
  onRequestDelete?: (id: string) => void
  isLoggedIn: boolean
  isAdmin?: boolean
  /** Prefix rows with their 1-based rank (home rankings). */
  ranked?: boolean
  label?: string
  /** One extra column after ELO, e.g. the similarity match on profiles. */
  extraColumn?: { wide?: boolean; header: string; render: (player: PlayerRowData) => ReactNode }
  /** Lets rows be dragged; a dropped player takes the place of the target. */
  onReorder?: (playerId: string, targetId: string) => void
}

export const tableHeadCellClassName =
  "bg-[#f4f7f6] px-2 py-3 text-left text-[11px] font-semibold tracking-[0.06em] whitespace-nowrap text-[#59635f] uppercase first:rounded-l-[7px] first:pl-3 last:rounded-r-[7px]"

/** docs/web-design-v2 players table: one row layout for every width; secondary columns drop out. */
const PlayersTable = memo(
  ({
    players,
    onRequestDelete,
    isLoggedIn,
    isAdmin,
    ranked = false,
    label = "Players",
    extraColumn,
    onReorder,
  }: PlayersTableProps) => {
    const [draggedId, setDraggedId] = useState("")
    const [overId, setOverId] = useState("")
    const endDrag = () => {
      setDraggedId("")
      setOverId("")
    }

    if (players.length === 0) {
      return (
        <div className="p-8 text-center">
          <Text tone="subtle">No players found matching your criteria.</Text>
        </div>
      )
    }

    return (
      <div className="@container min-w-0 overflow-x-auto pb-1 sm:px-3">
        <table
          className="w-full table-fixed border-collapse text-sm @2xl:table-auto"
          aria-label={label}
        >
          <caption className="sr-only">
            Player directory with club, country, position, age, ELO, market value, and actions.
          </caption>
          <thead>
            <tr>
              {ranked ? (
                <th scope="col" className={`${tableHeadCellClassName} hidden @2xl:table-cell`}>
                  #
                </th>
              ) : null}
              <th scope="col" className={tableHeadCellClassName}>
                Player
              </th>
              <th scope="col" className={`${tableHeadCellClassName} hidden @2xl:table-cell`}>
                Country
              </th>
              <th
                scope="col"
                className={`${tableHeadCellClassName} hidden w-28 @[490px]:table-cell`}
              >
                Pos
              </th>
              <th
                scope="col"
                className={`${tableHeadCellClassName} hidden w-14 @[550px]:table-cell`}
              >
                Age
              </th>
              <th
                scope="col"
                className={`${tableHeadCellClassName} w-[54px] ${extraColumn?.wide ? "hidden @[330px]:table-cell" : ""}`}
              >
                ELO
              </th>
              {extraColumn ? (
                <th
                  scope="col"
                  className={`${tableHeadCellClassName} ${extraColumn.wide ? "w-[128px]" : "w-[68px]"} @2xl:w-auto`}
                >
                  {extraColumn.header}
                </th>
              ) : null}
              <th scope="col" className={`${tableHeadCellClassName} hidden @2xl:table-cell`}>
                Value
              </th>
              {!extraColumn || (isAdmin && onRequestDelete) ? (
                <th
                  scope="col"
                  className={`${tableHeadCellClassName} ${isAdmin && onRequestDelete ? "w-[90px]" : "w-12"} text-right`}
                >
                  <span className="sr-only">Actions</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {players.map((player, index) => (
              <PlayerTableRow
                key={player._id}
                rank={ranked ? index + 1 : undefined}
                player={player}
                onRequestDelete={onRequestDelete}
                isLoggedIn={isLoggedIn}
                isAdmin={isAdmin}
                wideExtra={extraColumn?.wide}
                extra={extraColumn ? extraColumn.render(player) : undefined}
                isDropTarget={overId === player._id && draggedId !== player._id}
                dragProps={
                  onReorder && {
                    draggable: true,
                    onDragStart: (event) => {
                      event.dataTransfer.effectAllowed = "move"
                      // Without this, a drag that starts on the name moves its link.
                      event.dataTransfer.setData("text/plain", player.name)
                      event.dataTransfer.setDragImage(event.currentTarget, 20, 20)
                      setDraggedId(player._id)
                    },
                    onDragOver: (event) => {
                      if (!draggedId) return
                      event.preventDefault()
                      setOverId(player._id)
                    },
                    onDrop: (event) => {
                      event.preventDefault()
                      if (draggedId && draggedId !== player._id) onReorder(draggedId, player._id)
                      endDrag()
                    },
                    onDragEnd: endDrag,
                  }
                }
              />
            ))}
          </tbody>
        </table>
      </div>
    )
  },
)

PlayersTable.displayName = "PlayersTable"

export default PlayersTable

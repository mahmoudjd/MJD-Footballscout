"use client"

import { memo, type ReactNode } from "react"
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
  extraColumn?: { header: string; render: (player: PlayerRowData) => ReactNode }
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
  }: PlayersTableProps) => {
    if (players.length === 0) {
      return (
        <div className="p-8 text-center">
          <Text tone="subtle">No players found matching your criteria.</Text>
        </div>
      )
    }

    return (
      <div className="overflow-x-auto px-2 pb-1 sm:px-3">
        <table className="w-full border-collapse text-sm" aria-label={label}>
          <caption className="sr-only">
            Player directory with club, country, position, age, ELO, market value, and actions.
          </caption>
          <thead>
            <tr>
              {ranked ? (
                <th scope="col" className={tableHeadCellClassName}>
                  #
                </th>
              ) : null}
              <th scope="col" className={tableHeadCellClassName}>
                Player
              </th>
              <th scope="col" className={`${tableHeadCellClassName} hidden md:table-cell`}>
                Country
              </th>
              <th scope="col" className={tableHeadCellClassName}>
                Pos
              </th>
              <th scope="col" className={`${tableHeadCellClassName} hidden sm:table-cell`}>
                Age
              </th>
              <th scope="col" className={tableHeadCellClassName}>
                ELO
              </th>
              {extraColumn ? (
                <th scope="col" className={tableHeadCellClassName}>
                  {extraColumn.header}
                </th>
              ) : null}
              <th scope="col" className={`${tableHeadCellClassName} hidden md:table-cell`}>
                Value
              </th>
              <th scope="col" className={`${tableHeadCellClassName} text-right`}>
                <span className="sr-only">Actions</span>
              </th>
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
                extra={extraColumn ? extraColumn.render(player) : undefined}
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

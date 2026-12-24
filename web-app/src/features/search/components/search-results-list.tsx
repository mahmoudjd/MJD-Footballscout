import { SearchPlayerType } from "@/lib/types/player"
import { SearchPlayerCard } from "@/features/search/components/SearchPlayerCard"
import { Panel } from "@/components/ui/panel"

interface SearchResultsListProps {
  players: SearchPlayerType[]
}

export function SearchResultsList({ players }: SearchResultsListProps) {
  if (players.length === 0) return null

  return (
    <Panel className="mt-0 overflow-hidden p-0">
      <div className="flex flex-col divide-y divide-stone-200">
        {players.map((player, index) => (
          <SearchPlayerCard
            player={player}
            key={
              player._id ||
              player.transfermarktId ||
              (player.sportsDbId && "sportsdb-" + player.sportsDbId) ||
              `${player.fullName}-${player.country}-${index}`
            }
          />
        ))}
      </div>
    </Panel>
  )
}

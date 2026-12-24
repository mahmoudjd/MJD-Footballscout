import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import type { PlayerType } from "@/lib/types/player"
import { StatusState } from "@/components/ui/status-state"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { Input } from "@/components/ui/input"
import { Chip } from "@/components/ui/chip"
import { OutlineIcons } from "@/components/icons/outline-icons"
import PlayersTable from "@/features/players/components/PlayersTable"

type CompareSelectionPanelProps = {
  selectedIds: string[]
  selectedPreview: PlayerType[]
  selectedOverflow: number
  search: string
  onSearchChange: (value: string) => void
  onApplySelection: () => void
  onCompareAllPlayers: () => void
  onClearSelection: () => void
  selectionDirty: boolean
  allPlayersCount: number
  isPlayersLoading: boolean
  isPlayersError: boolean
  visibleCandidates: PlayerType[]
  selectedSet: Set<string>
  onTogglePlayer: (playerId: string) => void
  hasMoreCandidates: boolean
  onLoadMoreCandidates: () => void
}

export function CompareSelectionPanel({
  selectedIds,
  selectedPreview,
  selectedOverflow,
  search,
  onSearchChange,
  onApplySelection,
  onCompareAllPlayers,
  onClearSelection,
  selectionDirty,
  allPlayersCount,
  isPlayersLoading,
  isPlayersError,
  visibleCandidates,
  selectedSet,
  onTogglePlayer,
  hasMoreCandidates,
  onLoadMoreCandidates,
}: CompareSelectionPanelProps) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={onApplySelection}
          disabled={selectedIds.length < 2 || !selectionDirty}
          variant="primary"
          size="sm"
        >
          Compare selected players
        </Button>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                onClick={onCompareAllPlayers}
                disabled={isPlayersLoading || allPlayersCount < 2}
                variant="outline"
                size="sm"
              >
                Compare all players ({allPlayersCount})
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              Runs ranking against all currently available players.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <Button
          type="button"
          onClick={onClearSelection}
          disabled={selectedIds.length === 0}
          variant="outline"
          size="sm"
        >
          Clear selection
        </Button>
      </div>

      <div>
        <label htmlFor="compare-player-search" className="sr-only">
          Search Players for Comparison
        </label>
        <Input
          id="compare-player-search"
          name="comparePlayerSearch"
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by name, club, country, or position…"
          autoComplete="off"
          spellCheck={false}
        />
      </div>

      <div className="rounded-[9px] border border-stone-200 bg-[#f5f7f6] p-3">
        {selectedIds.length === 0 ? (
          <Text as="p" tone="muted">
            No players selected.
          </Text>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {selectedPreview.map((player) => (
              <Chip key={player._id} tone="success">
                {player.name}
              </Chip>
            ))}
            {selectedOverflow > 0 && <Chip tone="slate">+{selectedOverflow} more</Chip>}
          </div>
        )}
      </div>

      {isPlayersLoading && <LoadingSkeleton layout="players" label="Loading players" />}
      {isPlayersError && <StatusState tone="error" title="Unable to load players" />}

      {!isPlayersLoading && !isPlayersError && (
        <>
          <div className="max-h-[62vh] overflow-y-auto">
            {visibleCandidates.length === 0 ? (
              <div className="p-4">
                <StatusState
                  tone="empty"
                  title="No players found"
                  description="Try a different search term."
                />
              </div>
            ) : (
              <PlayersTable
                players={visibleCandidates}
                isLoggedIn
                label="Players to compare"
                extraColumn={{
                  header: "Pick",
                  render: (player) => {
                    const selected = selectedSet.has(player._id)
                    return (
                      <Button
                        type="button"
                        onClick={() => onTogglePlayer(player._id)}
                        variant={selected ? "primary" : "outline"}
                        size="xs"
                        aria-pressed={selected}
                        aria-label={`${selected ? "Remove" : "Add"} ${player.name} ${selected ? "from" : "to"} the comparison`}
                      >
                        {selected ? (
                          <OutlineIcons.CheckIcon className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <OutlineIcons.PlusIcon className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span className="hidden @2xl:inline">{selected ? "Selected" : "Add"}</span>
                      </Button>
                    )
                  },
                }}
              />
            )}
          </div>
          {hasMoreCandidates && (
            <Button type="button" onClick={onLoadMoreCandidates} variant="outline" size="sm">
              Load more players
            </Button>
          )}
        </>
      )}
    </>
  )
}

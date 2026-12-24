"use client"

import { useMemo, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { PlayerPortrait } from "@/components/ui/player-portrait"
import { Select } from "@/components/ui/select"
import { savePlayer } from "@/features/players/api/players-api"
import {
  formatAge,
  formatMarketValue,
  getPlayerDisplayName,
} from "@/features/players/components/player-utils"
import { usePlayersQuery } from "@/features/players/hooks/usePlayersQuery"
import {
  addPicks,
  addPicksAtOnce,
  findPlayers,
  pickerPositions,
  pickKey,
  type PickerPosition,
  type PlayerPick,
} from "@/features/players/lib/player-picker"
import { useCatalogueSuggestions } from "@/features/search/hooks/usePlayerSearchMutation"
import { cn } from "@/lib/cn"
import { useDebounce } from "@/lib/hooks/useDebounce"
import { useToast } from "@/lib/hooks/useToast"
import { queryKeys } from "@/lib/react-query/query-keys"
import type { SearchPlayerType } from "@/lib/types/player"
import type { RecruitmentPriorityType } from "@/lib/types/recruitment"

const pageSize = 40
const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
]

interface PickerProps {
  title: string
  description: string
  /** Called for one player after the other. */
  onAdd?: (playerId: string, priority: RecruitmentPriorityType) => unknown
  /** Called once with all players, instead of `onAdd`. */
  onAddAll?: (playerIds: string[]) => unknown
  /** Refreshes the page behind the picker once everything is added. */
  onAdded?: () => Promise<unknown>
  /** Shown as already added. */
  takenIds?: ReadonlySet<string>
  /** Offered first, for example the players on a watchlist. */
  watchlistIds?: ReadonlySet<string>
  withPriority?: boolean
  /** Choosing a player closes the picker right away. */
  single?: boolean
}

export function PlayerPicker({
  open,
  onOpenChange,
  ...props
}: PickerProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [saving, setSaving] = useState(false)
  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent size={props.single ? "md" : "lg"}>
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
          <DialogDescription>{props.description}</DialogDescription>
        </DialogHeader>
        <PickerBody
          {...props}
          saving={saving}
          setSaving={setSaving}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function PlayerSummary({ player, details }: { player: SearchPlayerType; details: string[] }) {
  const name = getPlayerDisplayName(player)
  return (
    <>
      <PlayerPortrait image={player.image} name={name} sizes="40px" className="w-10 rounded-lg" />
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-bold text-emerald-950">{name}</span>
        <span className="block truncate text-xs text-stone-500">
          {details.filter(Boolean).join(" · ")}
        </span>
      </span>
    </>
  )
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: string
}) {
  return (
    <Button
      size="xs"
      variant={active ? "primary" : "outline"}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}

function PickerBody({
  onAdd = () => {},
  onAddAll,
  onAdded,
  takenIds,
  watchlistIds,
  withPriority,
  single,
  saving,
  setSaving,
  onClose,
}: PickerProps & {
  saving: boolean
  setSaving: (saving: boolean) => void
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [search, setSearch] = useState("")
  const [position, setPosition] = useState<PickerPosition | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [limit, setLimit] = useState(pageSize)
  const [picks, setPicks] = useState<PlayerPick[]>([])
  const [error, setError] = useState("")

  const onlyIds = !showAll && watchlistIds?.size ? watchlistIds : undefined
  const query = search.trim()
  const debouncedQuery = useDebounce(query)
  const playersQuery = usePlayersQuery()
  const catalogueQuery = useCatalogueSuggestions(debouncedQuery, !onlyIds)
  const { saved, unsaved } = useMemo(
    () =>
      findPlayers({
        players: playersQuery.data ?? [],
        // Never show matches for an earlier search.
        catalogue: debouncedQuery === query ? (catalogueQuery.data ?? []) : [],
        search: query,
        position,
        onlyIds,
      }),
    [playersQuery.data, catalogueQuery.data, debouncedQuery, query, position, onlyIds],
  )
  const isTaken = (player: SearchPlayerType) => Boolean(player._id && takenIds?.has(player._id))
  const selected = picks.filter(({ player }) => !isTaken(player))
  const isSearching =
    playersQuery.isLoading ||
    (!onlyIds && query.length >= 3 && (debouncedQuery !== query || catalogueQuery.isFetching))

  const submit = async (chosen: PlayerPick[]) => {
    setSaving(true)
    setError("")
    const failed = onAddAll
      ? await addPicksAtOnce(chosen, savePlayer, onAddAll)
      : await addPicks(chosen, savePlayer, onAdd)
    if (chosen.some(({ player }) => !player._id))
      await queryClient.invalidateQueries({ queryKey: queryKeys.players.all })
    await onAdded?.()
    setSaving(false)
    if (failed.length) {
      setPicks(failed)
      setError(
        `${failed.map(({ player }) => getPlayerDisplayName(player)).join(", ")} could not be added. Try again.`,
      )
      return
    }
    if (!single)
      toast.success(chosen.length === 1 ? "Player added" : `${chosen.length} players added`)
    onClose()
  }

  const toggle = (player: SearchPlayerType) => {
    const key = pickKey(player)
    setPicks((current) =>
      current.some((pick) => pickKey(pick.player) === key)
        ? current.filter((pick) => pickKey(pick.player) !== key)
        : [...current, { player, priority: "medium" }],
    )
  }

  const renderRow = (player: SearchPlayerType) => {
    const key = pickKey(player)
    const taken = isTaken(player)
    const content = (
      <>
        <PlayerSummary
          player={player}
          details={[
            player.position,
            player.currentClub || player.country,
            player.age ? `${formatAge(player.age)} yrs` : "",
            player.value ? formatMarketValue(player.value, player.currency) : "",
          ]}
        />
        <span className="shrink-0 text-xs font-semibold text-stone-600 tabular-nums">
          {taken ? "Added" : player._id ? `ELO ${player.elo || "—"}` : "New"}
        </span>
      </>
    )
    const className =
      "flex w-full items-center gap-3 rounded-lg px-2 py-2.5 has-focus-visible:outline-2 has-focus-visible:outline-focus"
    return (
      <li key={key}>
        {single ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => void submit([{ player, priority: "medium" }])}
            className={cn(className, "hover:bg-emerald-50 disabled:opacity-60")}
          >
            {content}
          </button>
        ) : (
          <label
            className={cn(className, taken ? "opacity-60" : "cursor-pointer hover:bg-emerald-50")}
          >
            <Input
              type="checkbox"
              className="h-5 min-h-0 w-5 shrink-0 rounded-sm p-0 accent-emerald-700 shadow-none"
              checked={taken || picks.some((pick) => pickKey(pick.player) === key)}
              disabled={taken || saving}
              onChange={() => toggle(player)}
            />
            {content}
          </label>
        )}
      </li>
    )
  }

  const errorMessage = error ? (
    <p role="alert" className="pb-2 text-sm text-red-700">
      {error}
    </p>
  ) : null

  const resetLimit = () => setLimit(pageSize)

  return (
    <div className="mt-4 space-y-3">
      <Input
        type="search"
        aria-label="Search players"
        placeholder="Search name, club or country…"
        autoComplete="off"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value)
          resetLimit()
        }}
      />
      {watchlistIds?.size ? (
        <div role="group" aria-label="Source" className="flex flex-wrap gap-1.5">
          <FilterButton active={!showAll} onClick={() => setShowAll(false)}>
            From watchlists
          </FilterButton>
          <FilterButton active={showAll} onClick={() => setShowAll(true)}>
            All players
          </FilterButton>
        </div>
      ) : null}
      <div role="group" aria-label="Position" className="flex flex-wrap gap-1.5">
        {[null, ...pickerPositions].map((value) => (
          <FilterButton
            key={value ?? "all"}
            active={position === value}
            onClick={() => {
              setPosition(value)
              resetLimit()
            }}
          >
            {value ? `${value}s` : "All positions"}
          </FilterButton>
        ))}
      </div>

      <div className={cn("grid gap-5", !single && "md:grid-cols-[minmax(0,1fr)_18rem]")}>
        <div className="h-[30vh] overflow-y-auto overscroll-contain md:h-[46vh]">
          {saved.length ? <ul>{saved.slice(0, limit).map(renderRow)}</ul> : null}
          {saved.length > limit ? (
            <Button variant="ghost" fullWidth onClick={() => setLimit(limit + pageSize)}>
              Show more
            </Button>
          ) : null}
          {unsaved.length ? (
            <>
              <h3 className="px-2 pt-3 text-xs font-semibold text-stone-500">
                More from the catalogue
              </h3>
              <ul>{unsaved.map(renderRow)}</ul>
            </>
          ) : null}
          {isSearching ? <LoadingSkeleton label="Loading players" rows={3} /> : null}
          {playersQuery.isError ? (
            <p role="alert" className="p-2 text-sm text-red-700">
              Player list unavailable.{" "}
              <button type="button" className="underline" onClick={() => playersQuery.refetch()}>
                Retry
              </button>
            </p>
          ) : null}
          {!saved.length && !unsaved.length && !isSearching && !playersQuery.isError ? (
            <div role="status" className="space-y-3 py-8 text-center text-sm text-stone-500">
              <p>{onlyIds ? "No match on your watchlists." : "No players found."}</p>
              {onlyIds ? (
                <Button size="xs" variant="outline" onClick={() => setShowAll(true)}>
                  Search all players
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        {single ? null : (
          <section
            aria-label="Selected players"
            className="flex flex-col rounded-xl bg-stone-50 p-3 md:h-[46vh]"
          >
            <h3 className="text-sm font-bold" aria-live="polite">
              {selected.length} selected
            </h3>
            {selected.length ? null : (
              <p className="mt-1 text-xs text-stone-500">Tick the players you want to add.</p>
            )}
            <ul className="mt-2 max-h-40 flex-1 space-y-2 overflow-y-auto md:max-h-none">
              {selected.map(({ player, priority }) => {
                const key = pickKey(player)
                const name = getPlayerDisplayName(player)
                return (
                  <li key={key} className="rounded-lg bg-white p-2">
                    <div className="flex items-center gap-2">
                      <PlayerSummary player={player} details={[player.position]} />
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        disabled={saving}
                        aria-label={`Remove ${name}`}
                        onClick={() => toggle(player)}
                      >
                        <OutlineIcons.XMarkIcon className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                    {withPriority ? (
                      <Select
                        value={priority}
                        disabled={saving}
                        options={priorityOptions}
                        ariaLabel={`Priority for ${name}`}
                        triggerClassName="mt-2 h-9 min-h-9 rounded-lg px-2 text-xs"
                        onValueChange={(value) =>
                          setPicks((current) =>
                            current.map((pick) =>
                              pickKey(pick.player) === key
                                ? { ...pick, priority: value as RecruitmentPriorityType }
                                : pick,
                            ),
                          )
                        }
                      />
                    ) : null}
                  </li>
                )
              })}
            </ul>
            <div className="sticky -bottom-[23px] -mb-3 bg-stone-50 py-3">
              {errorMessage}
              <Button
                fullWidth
                disabled={!selected.length || saving}
                onClick={() => void submit(selected)}
              >
                {saving
                  ? "Adding…"
                  : selected.length > 1
                    ? `Add ${selected.length} players`
                    : "Add player"}
              </Button>
            </div>
          </section>
        )}
      </div>
      {single ? errorMessage : null}
    </div>
  )
}

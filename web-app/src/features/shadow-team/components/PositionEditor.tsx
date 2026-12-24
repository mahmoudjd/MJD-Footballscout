import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRightIcon, MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PlayerPortrait } from "@/components/ui/player-portrait"
import { Panel } from "@/components/ui/panel"
import { usePlayersQuery } from "@/features/players/hooks/usePlayersQuery"
import type { PlayerReferenceType } from "@/lib/types/player"
import type { ShadowTeamDetailType, ShadowTeamSlotType } from "@/lib/types/shadow-team"
import {
  availableCandidates,
  nextVacancy,
  playerLabel,
  playersAt,
  searchCandidates,
  shortlistLimit,
  type LineupAction,
} from "../lineup"

function PlayerLink({ player, caption }: { player: PlayerReferenceType; caption: string }) {
  const name = playerLabel(player)
  return (
    <Link
      href={`/players/${player._id}`}
      prefetch={false}
      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md hover:text-emerald-700"
    >
      <PlayerPortrait
        name={name}
        image={player.image}
        sizes="40px"
        className="w-10 rounded-lg text-xs"
      />
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold">{name}</span>
        <span className="block truncate text-xs text-stone-500">{caption}</span>
      </span>
    </Link>
  )
}

interface PositionProps {
  team: ShadowTeamDetailType
  slot: ShadowTeamSlotType
  saving: boolean
  onEdit: (action: LineupAction, playerId: string) => void
}

function CandidateList({ team, slot, saving, onEdit }: PositionProps) {
  const catalogue = usePlayersQuery()
  const [search, setSearch] = useState("")
  const [limit, setLimit] = useState(20)
  const candidates = useMemo(
    () => availableCandidates(team, slot, catalogue.data ?? []),
    [team, slot, catalogue.data],
  )
  const matches = searchCandidates(candidates, search)
  const hasStarter = playersAt(team.assignments, slot.id).length > 0
  return (
    <div className="mt-4 border-t border-stone-200 pt-4">
      <label htmlFor="candidate-search" className="block text-sm font-bold">
        {hasStarter ? "Add an alternative" : "Choose a starter"}
      </label>
      <div className="relative my-2">
        <MagnifyingGlassIcon aria-hidden className="absolute top-3 left-3 size-5 text-stone-500" />
        <Input
          type="search"
          id="candidate-search"
          placeholder="Search name, club or country"
          className="pl-10"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setLimit(20)
          }}
        />
      </div>
      <p className="text-xs text-stone-500">
        Available {slot.positionGroup.toLowerCase()}s ·{" "}
        {hasStarter ? "Similar players first" : "Highest ELO first"}
      </p>
      {catalogue.isError && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          Player list unavailable.{" "}
          <button className="underline" onClick={() => catalogue.refetch()}>
            Retry
          </button>
        </p>
      )}
      <ul
        key={search}
        className="mt-2 max-h-[24rem] divide-y divide-stone-100 overflow-y-auto px-1"
      >
        {matches.slice(0, limit).map(({ player, score, reasons }) => (
          <li key={player._id} className="flex items-center gap-2 py-2.5">
            <PlayerLink player={player} caption={player.currentClub || player.country} />
            <span className="text-right text-xs font-semibold">
              {hasStarter && score !== null && (
                <span className="block text-emerald-700" title={reasons.join(" · ")}>
                  {score}% fit
                </span>
              )}
              <span className="text-stone-600">ELO {player.elo || "—"}</span>
            </span>
            <Button
              variant="outline"
              size="xs"
              className="min-h-10 shrink-0 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              disabled={saving}
              aria-label={"Add " + playerLabel(player)}
              onClick={() => onEdit("add", player._id)}
            >
              Add
            </Button>
          </li>
        ))}
        {matches.length > limit && (
          <li>
            <Button variant="ghost" fullWidth onClick={() => setLimit(limit + 20)}>
              Show more
            </Button>
          </li>
        )}
      </ul>
      {!matches.length && catalogue.isLoading && (
        <LoadingSkeleton label="Loading players" rows={4} />
      )}
      {!matches.length && !catalogue.isLoading && !catalogue.isError && (
        <p role="status" className="py-5 text-center text-sm text-stone-500">
          {search.trim()
            ? "No available players match your search."
            : "No available players for this position."}
        </p>
      )}
    </div>
  )
}

export function PositionEditor({
  onSelect,
  ...props
}: PositionProps & { onSelect: (slot: ShadowTeamSlotType) => void }) {
  const { team, slot, saving, onEdit } = props
  const ids = playersAt(team.assignments, slot.id)
  const next = nextVacancy(team, slot)
  return (
    <Panel className="max-lg:border-0">
      <div className="flex items-center justify-between gap-2 max-lg:pr-10">
        <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
          {slot.shortLabel}
        </span>
        {next && (
          <Button
            variant="ghost"
            size="xs"
            className="px-1 text-emerald-700"
            disabled={saving}
            onClick={() => onSelect(next)}
          >
            Next open · {next.shortLabel}
            <ArrowRightIcon className="size-4" aria-hidden />
          </Button>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2" aria-live="polite">
        <h2>{slot.label}</h2>
        <span className="shrink-0 text-xs font-semibold text-stone-500">
          {saving ? "Saving…" : ids.length + " / " + shortlistLimit}
        </span>
      </div>
      {ids.length > 0 && (
        <ol className="mt-3 space-y-1">
          {ids.map((id, index) => {
            const player = team.players.find((item) => item._id === id)
            const duplicate = team.analytics.duplicatePlayers.find((item) => item.playerId === id)
            const name = player ? playerLabel(player) : "Unavailable player"
            return (
              <li
                key={id}
                className="flex flex-wrap items-center gap-1 rounded-lg p-2 first:bg-emerald-50"
              >
                {player ? (
                  <PlayerLink
                    player={player}
                    caption={
                      (index === 0 ? "Starter" : "Alternative " + index) +
                      " · ELO " +
                      (player.elo || "—")
                    }
                  />
                ) : (
                  <span className="flex-1 text-sm">{name}</span>
                )}
                {index > 0 && player && (
                  <Button
                    size="xs"
                    variant="outline"
                    className="px-2"
                    disabled={saving}
                    aria-label={"Start " + name}
                    onClick={() => onEdit("promote", id)}
                  >
                    Start
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={saving}
                  aria-label={"Remove " + name}
                  onClick={() => onEdit("remove", id)}
                >
                  <XMarkIcon aria-hidden className="size-5" />
                </Button>
                {duplicate && (
                  <span className="w-full text-xs text-amber-800">
                    Also at{" "}
                    {duplicate.slotIds
                      .filter((other) => other !== slot.id)
                      .join(", ")
                      .toUpperCase()}
                  </span>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {ids.length < shortlistLimit ? (
        <CandidateList key={ids.length} {...props} />
      ) : (
        <p className="mt-4 text-sm text-stone-500">
          Shortlist full. Remove a player to add another.
        </p>
      )}
    </Panel>
  )
}

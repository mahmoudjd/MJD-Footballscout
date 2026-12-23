import Link from "next/link"
import { Panel } from "@/components/ui/panel"
import { Text } from "@/components/ui/text"
import { PlayerPortrait } from "@/components/ui/player-portrait"
import { Skeleton } from "@/components/ui/skeleton"
import {
  useShadowTeamsQuery,
  useShadowTeamQuery,
} from "@/features/shadow-team/hooks/useShadowTeams"

export function SquadPreview() {
  const teams = useShadowTeamsQuery()
  const detail = useShadowTeamQuery(teams.data?.[0]?._id ?? "")
  const team = detail.data
  return (
    <Panel>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Text as="h2" variant="h2">
          My squad
        </Text>
        <Link
          href="/shadow-team"
          className="text-sm font-semibold text-emerald-700 hover:underline"
        >
          Open squad
        </Link>
      </div>
      {teams.isLoading || detail.isLoading ? (
        <Skeleton className="h-72" />
      ) : teams.isError || detail.isError ? (
        <Text tone="muted">Squad unavailable.</Text>
      ) : team ? (
        <div>
          <div className="mb-3 flex justify-between gap-2 text-sm">
            <b className="truncate">{team.name}</b>
            <span className="shrink-0">{team.formation}</span>
          </div>
          <div className="relative h-[400px] overflow-hidden rounded-xl bg-[repeating-linear-gradient(#ffffff08_0_10%,transparent_10%_20%),linear-gradient(#14624d,#14624d)] text-white">
            <div aria-hidden="true" className="absolute inset-3 rounded-sm border border-white/30">
              <div className="absolute top-1/2 w-full border-t border-white/30" />
              <div className="absolute top-1/2 left-1/2 size-20 -translate-1/2 rounded-full border border-white/30" />
              <div className="mx-auto h-[14%] w-1/2 border border-t-0 border-white/30" />
              <div className="absolute bottom-0 left-1/4 h-[14%] w-1/2 border border-b-0 border-white/30" />
            </div>
            {team.slots.map((slot) => {
              const id = team.assignments.find((item) => item.slotId === slot.id)?.playerIds[0]
              const player = team.players.find((item) => item._id === id)
              return (
                <Link
                  href={player ? `/players/${player._id}` : "/shadow-team"}
                  aria-label={slot.label + " · " + (player?.name ?? "Open squad")}
                  key={slot.id}
                  title={slot.label}
                  style={{ left: slot.x + "%", top: slot.y + "%" }}
                  className="absolute flex w-[16%] -translate-1/2 flex-col items-center gap-0.5 rounded focus-visible:outline-2"
                >
                  {player ? (
                    <PlayerPortrait
                      name={player.name}
                      image={player.image}
                      sizes="32px"
                      className="size-8 rounded-full border border-white text-xs"
                    />
                  ) : (
                    <span className="grid size-8 place-items-center rounded-full border border-dashed border-white/70 bg-emerald-950/30 text-xs font-semibold">
                      {slot.shortLabel}
                    </span>
                  )}
                  {player ? (
                    <span className="max-w-full truncate rounded bg-emerald-950/80 px-1 text-[11px]">
                      {player.name}
                    </span>
                  ) : null}
                </Link>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-emerald-50 p-6 text-sm">
          <p>Choose a formation and add players to your first squad.</p>
          <Link
            className="mt-4 inline-block font-semibold text-emerald-700 hover:underline"
            href="/shadow-team"
          >
            Build a squad
          </Link>
        </div>
      )}
    </Panel>
  )
}

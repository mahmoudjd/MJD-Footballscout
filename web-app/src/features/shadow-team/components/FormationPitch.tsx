import type { ReactNode } from "react"
import { PlusIcon } from "@heroicons/react/24/outline"
import { PlayerPortrait } from "@/components/ui/player-portrait"
import { cn } from "@/lib/cn"
import type { ShadowTeamDetailType, ShadowTeamSlotType } from "@/lib/types/shadow-team"
import { playerLabel, playersAt } from "../lineup"

export function Pitch({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative isolate overflow-hidden rounded-xl bg-[repeating-linear-gradient(#ffffff08_0_10%,transparent_10%_20%),radial-gradient(ellipse_at_center,#167456,#09513f)] text-white",
        className,
      )}
    >
      <div aria-hidden className="absolute inset-[3.5%] border border-white/35">
        <div className="absolute top-1/2 w-full border-t border-white/35" />
        <div className="absolute top-1/2 left-1/2 grid aspect-square w-[19%] -translate-1/2 place-items-center rounded-full border border-white/35">
          <span className="size-1.5 rounded-full bg-white/50" />
        </div>
        {["top-0", "bottom-0 rotate-180"].map((side) => (
          <div
            key={side}
            className={cn(
              "absolute left-1/4 h-[15%] w-1/2 border border-t-0 border-white/35",
              side,
            )}
          >
            <div className="mx-auto h-1/3 w-[44%] border border-t-0 border-white/35" />
            <div className="absolute top-2/3 left-1/2 size-1 -translate-1/2 rounded-full bg-white/50" />
            <div className="absolute top-full left-[33%] h-1/4 w-[34%] rounded-b-[100%] border border-t-0 border-white/35" />
          </div>
        ))}
      </div>
      {children}
    </div>
  )
}

// Leave room for name tags along the central axis of the 3-5-2.
const threeBackY: Record<string, number> = { lwb: 39, lcm: 41, rcm: 41, rwb: 39, dm: 55, cb: 73 }

export function FormationPitch({
  team,
  selected,
  saving,
  onSelect,
}: {
  team: ShadowTeamDetailType
  selected: ShadowTeamSlotType
  saving: boolean
  onSelect: (slot: ShadowTeamSlotType, button: HTMLButtonElement) => void
}) {
  return (
    <Pitch className="h-[clamp(28rem,105vw,35rem)] lg:h-[clamp(32rem,60vh,39rem)]">
      {team.slots.map((slot) => {
        const ids = playersAt(team.assignments, slot.id)
        const primary = team.players.find((player) => player._id === ids[0])
        const active = selected.id === slot.id
        const y =
          slot.id === "gk"
            ? 91
            : team.formation === "3-5-2"
              ? (threeBackY[slot.id] ?? slot.y)
              : slot.y
        const name = primary ? playerLabel(primary) : ids.length ? "Unavailable" : ""
        return (
          <button
            type="button"
            key={slot.id}
            aria-disabled={saving}
            aria-pressed={active}
            aria-label={name ? slot.label + " · " + name : "Add player · " + slot.label}
            title={name || slot.label}
            className="group absolute flex w-[20%] max-w-28 -translate-1/2 cursor-pointer touch-manipulation flex-col items-center gap-1 rounded-lg focus-visible:outline-2 focus-visible:outline-white aria-disabled:cursor-wait"
            style={{ left: slot.x + "%", top: y + "%" }}
            onClick={(event) => onSelect(slot, event.currentTarget)}
          >
            <span
              className={cn(
                "relative grid size-10 place-items-center rounded-full shadow-sm transition-colors sm:size-12",
                primary
                  ? "ring-2 ring-white"
                  : "border border-dashed border-white/80 bg-emerald-950/25 group-hover:bg-emerald-950/50",
                active &&
                  "border-solid border-transparent bg-lime-200 text-emerald-900 ring-[3px] ring-lime-200 ring-offset-2 ring-offset-emerald-800 group-hover:bg-lime-200",
              )}
            >
              {primary ? (
                <PlayerPortrait
                  image={primary.image}
                  name={name}
                  sizes="48px"
                  className="size-full rounded-full bg-white text-sm"
                />
              ) : ids.length ? (
                "?"
              ) : (
                <PlusIcon className="size-5" aria-hidden />
              )}
              {ids.length > 1 && (
                <span className="absolute -top-1 -right-2 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-emerald-950">
                  +{ids.length - 1}
                </span>
              )}
              {name && (
                <span className="absolute -bottom-1 rounded bg-emerald-950 px-1 text-[10px] font-bold text-white">
                  {slot.shortLabel}
                </span>
              )}
            </span>
            <span
              className={cn(
                "mt-0.5 max-w-full truncate rounded px-1.5 py-0.5 text-[11px] leading-tight font-semibold sm:text-xs",
                active ? "bg-lime-200 text-emerald-950" : "bg-emerald-950/65 text-white",
              )}
            >
              {name || slot.shortLabel}
            </span>
          </button>
        )
      })}
    </Pitch>
  )
}

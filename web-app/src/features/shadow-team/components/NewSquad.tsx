import { useState } from "react"
import { ArrowRightIcon, CheckIcon } from "@heroicons/react/24/outline"
import { ActionLink } from "@/components/ui/action-link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/ui/panel"
import { cn } from "@/lib/cn"
import {
  ShadowTeamFormationSchema,
  type ShadowTeamCreateInputType,
  type ShadowTeamFormationType,
} from "@/lib/types/shadow-team"
import { Pitch } from "./FormationPitch"

// Schematic rows for the preview. Saved squads use the server's precise slot coordinates.
const rows: Record<ShadowTeamFormationType, string[][]> = {
  "4-3-3": [
    ["LW", "ST", "RW"],
    ["LCM", "DM", "RCM"],
    ["LB", "LCB", "RCB", "RB"],
  ],
  "4-2-3-1": [["ST"], ["LW", "AM", "RW"], ["LDM", "RDM"], ["LB", "LCB", "RCB", "RB"]],
  "4-4-2": [
    ["LS", "RS"],
    ["LM", "LCM", "RCM", "RM"],
    ["LB", "LCB", "RCB", "RB"],
  ],
  "3-5-2": [
    ["LS", "RS"],
    ["LWB", "LCM", "DM", "RCM", "RWB"],
    ["LCB", "CB", "RCB"],
  ],
}

export function NewSquad({
  onCreate,
  onCancel,
  pending,
}: {
  onCreate?: (input: ShadowTeamCreateInputType) => void
  onCancel?: () => void
  pending?: boolean
}) {
  const [name, setName] = useState("")
  const [formation, setFormation] = useState<ShadowTeamFormationType>("4-3-3")
  return (
    <div className="grid items-center gap-5 md:grid-cols-[1.4fr_1fr] lg:gap-8">
      <Pitch className="flex h-[21rem] flex-col justify-around p-4 sm:h-[28rem] md:h-[32rem]">
        {[...rows[formation], ["GK"]].map((line) => (
          <div className="relative flex justify-around" key={line.join("-")}>
            {line.map((position) => (
              <span
                key={position}
                className={cn(
                  "grid size-10 place-items-center rounded-full border-2 border-white/60 bg-white text-xs font-bold text-emerald-900 shadow-md ring-4 ring-black/10 lg:size-14 lg:text-sm",
                  position === "GK" && "bg-lime-200",
                )}
              >
                {position}
              </span>
            ))}
          </div>
        ))}
      </Pitch>
      <Panel className="max-md:row-start-1">
        <h2>{onCreate ? "New squad" : "Choose a formation"}</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-500">
          {onCreate
            ? "Pick a formation, then select a position to add your first player."
            : "Preview each formation. Sign in to pick your starters and save up to four alternatives per position."}
        </p>
        <form
          className="mt-5 space-y-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (name.trim() && !pending) onCreate?.({ name: name.trim(), formation })
          }}
        >
          {onCreate && (
            <label className="block text-sm font-semibold">
              Squad name
              <Input
                required
                maxLength={80}
                className="mt-2"
                placeholder="First team"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
          )}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Formation</legend>
            <div className="grid grid-cols-2 gap-2">
              {ShadowTeamFormationSchema.options.map((option) => (
                <label
                  key={option}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-lg border px-3 py-3 text-sm font-semibold has-focus-visible:outline-2 has-focus-visible:outline-blue-500",
                    option === formation
                      ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                      : "border-stone-300 hover:bg-stone-50",
                  )}
                >
                  <Input
                    type="radio"
                    name="formation"
                    className="sr-only min-h-0 w-px p-0"
                    value={option}
                    checked={option === formation}
                    onChange={() => setFormation(option)}
                  />
                  {option}
                  {option === formation && <CheckIcon aria-hidden className="size-4" />}
                </label>
              ))}
            </div>
          </fieldset>
          {onCreate ? (
            <div className="flex gap-2">
              {onCancel && (
                <Button variant="outline" onClick={onCancel} disabled={pending}>
                  Cancel
                </Button>
              )}
              <Button type="submit" className="flex-1" disabled={!name.trim() || pending}>
                {pending ? "Creating…" : "Create squad"}
              </Button>
            </div>
          ) : (
            <ActionLink href="/login?callbackUrl=%2Fshadow-team">
              Sign in to build a squad <ArrowRightIcon className="size-4" aria-hidden />
            </ActionLink>
          )}
        </form>
      </Panel>
    </div>
  )
}

"use client"

import { useMemo, useState, type FormEvent } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { Text } from "@/components/ui/text"
import { PlayerPicker } from "@/features/players/components/PlayerPicker"
import { suggestSuccessors } from "@/features/recruitment/recruitment-tools"
import type { PlayerType } from "@/lib/types/player"
import type { RecruitmentWorkspaceInputType } from "@/lib/types/recruitment"

type Plan = RecruitmentWorkspaceInputType["replacementPlans"][number]

const replacementReasonOptions = [
  { value: "contract_end", label: "Contract End" },
  { value: "sale", label: "Potential Sale" },
  { value: "performance", label: "Performance" },
  { value: "age", label: "Age Profile" },
  { value: "depth", label: "Squad Depth" },
]

export function ReplacementPanel({
  players,
  plans,
  onSave,
}: {
  players: PlayerType[]
  plans: Plan[]
  onSave: (items: Plan[]) => void
}) {
  const [incumbent, setIncumbent] = useState("")
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [reason, setReason] = useState<Plan["reason"]>("contract_end")
  const byId = useMemo(() => new Map(players.map((player) => [player._id, player])), [players])
  const create = (e: FormEvent) => {
    e.preventDefault()
    if (!byId.has(incumbent)) return
    onSave([
      ...plans,
      {
        id: crypto.randomUUID(),
        incumbentPlayerId: incumbent,
        reason,
        targetPlayerIds: suggestSuccessors(players, incumbent),
        notes: "",
      },
    ])
    setIncumbent("")
  }
  return (
    <section>
      <Text as="h2" variant="h2" weight="extrabold">
        Squad-Gap & Replacement Planner
      </Text>
      <Text as="p" variant="body" tone="muted">
        Flag an outgoing or vulnerable squad role and compare immediate successors.
      </Text>
      <form
        onSubmit={create}
        className="mt-5 grid items-end gap-3 rounded-xl border border-stone-200 bg-emerald-50/35 p-3 sm:grid-cols-[1fr_14rem_auto] sm:p-4"
      >
        <div className="space-y-1.5">
          <span className="block text-sm font-semibold">Current Player</span>
          <Button variant="outline" fullWidth onClick={() => setIsPickerOpen(true)}>
            <span className="truncate">{byId.get(incumbent)?.name || "Choose player…"}</span>
          </Button>
          <PlayerPicker
            open={isPickerOpen}
            onOpenChange={setIsPickerOpen}
            title="Choose current player"
            description="Pick the player you may need to replace."
            single
            onAdd={setIncumbent}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="replacement-reason" className="block text-sm font-semibold">
            Reason
          </label>
          <Select
            id="replacement-reason"
            value={reason}
            onValueChange={(value) => setReason(value as typeof reason)}
            options={replacementReasonOptions}
            ariaLabel="Replacement reason"
          />
        </div>
        <Button type="submit" disabled={!incumbent}>
          Create Plan
        </Button>
      </form>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {plans.map((plan) => (
          <article key={plan.id} className="rounded-xl border border-stone-200 p-4">
            <div className="flex justify-between">
              <div>
                <Text as="h3" variant="title" weight="bold">
                  Replace {byId.get(plan.incumbentPlayerId)?.name || "Unknown"}
                </Text>
                <Text as="p" variant="caption" tone="muted">
                  {plan.reason.replaceAll("_", " ")}
                </Text>
              </div>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => onSave(plans.filter((item) => item.id !== plan.id))}
              >
                Delete
              </Button>
            </div>
            <Text as="p" variant="overline" className="mt-3">
              Recommended Successors
            </Text>
            <div className="mt-2 space-y-2">
              {plan.targetPlayerIds.map((targetId) => {
                const player = byId.get(targetId)
                return player ? (
                  <Link
                    key={targetId}
                    href={`/players/${targetId}`}
                    className="flex justify-between rounded-xl bg-emerald-50 p-2 text-sm font-semibold hover:bg-emerald-50"
                  >
                    <span>{player.name}</span>
                    <span className="tabular-nums">ELO {player.elo}</span>
                  </Link>
                ) : null
              })}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

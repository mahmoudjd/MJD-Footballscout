"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StatusState } from "@/components/ui/status-state"
import { Text } from "@/components/ui/text"
import { parseCompactCurrency } from "@/features/players/lib/player-filtering"
import { rankByFit } from "@/features/recruitment/recruitment-tools"
import type { PlayerType } from "@/lib/types/player"
import type { FitProfileType, RecruitmentCandidateType } from "@/lib/types/recruitment"

const money = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  notation: "compact",
})

function FitResults({
  profile,
  players,
  candidates,
}: {
  profile: FitProfileType
  players: PlayerType[]
  candidates: RecruitmentCandidateType[]
}) {
  return (
    <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {rankByFit(profile, players, candidates).map(({ player, score }) => (
        <Link
          key={player._id}
          href={`/players/${player._id}`}
          className="rounded-xl border border-stone-200 bg-white p-3 transition-[border-color,background-color] hover:border-emerald-600 hover:bg-[#ebf6f0] focus-visible:outline-3 focus-visible:outline-[#3888fa]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-bold text-emerald-950">{player.name}</span>
            <span className="inline-flex rounded-[5px] bg-[#e3f6eb] px-2 py-1 text-[13px] font-bold text-[#00673e] tabular-nums">
              {score}%
            </span>
          </div>
          <Text as="p" variant="caption" tone="muted">
            {player.position} · {player.age} years ·{" "}
            {money.format(parseCompactCurrency(player.value, player.currency))}
          </Text>
        </Link>
      ))}
    </div>
  )
}

export function FitPanel({
  players,
  candidates,
  profiles,
  onSave,
}: {
  players: PlayerType[]
  candidates: RecruitmentCandidateType[]
  profiles: FitProfileType[]
  onSave: (items: FitProfileType[]) => void
}) {
  const [name, setName] = useState("")
  const [activeId, setActiveId] = useState(profiles[0]?.id || "")
  const create = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const profile = {
      id: crypto.randomUUID(),
      name: name.trim(),
      targetAge: 24,
      maxValue: 20_000_000,
      weights: { elo: 40, age: 20, value: 20, scouting: 20 },
    }
    onSave([...profiles, profile])
    setActiveId(profile.id)
    setName("")
  }
  const active = profiles.find((profile) => profile.id === activeId) || profiles[0]
  return (
    <section>
      <Text as="h2" variant="h2" weight="extrabold">
        Recruitment Fit Score
      </Text>
      <Text as="p" variant="body" tone="muted">
        Rank the database against your club strategy and pipeline evidence.
      </Text>
      <form
        onSubmit={create}
        className="mt-5 flex flex-col gap-3 rounded-xl border border-stone-200 bg-emerald-50/35 p-3 sm:flex-row sm:items-end sm:p-4"
      >
        <label className="flex-1 text-sm font-semibold">
          Profile Name
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="First-team value strategy…"
            autoComplete="off"
          />
        </label>
        <Button type="submit" disabled={!name.trim()} className="sm:self-end">
          Create Fit Profile
        </Button>
      </form>
      {profiles.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {profiles.map((profile) => (
            <Button
              key={profile.id}
              onClick={() => setActiveId(profile.id)}
              size="sm"
              variant={active?.id === profile.id ? "primary" : "outline"}
              aria-pressed={active?.id === profile.id}
            >
              {profile.name}
            </Button>
          ))}
        </div>
      ) : null}
      {active ? (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <label className="text-sm font-semibold">
              Target Age
              <Input
                type="number"
                value={active.targetAge}
                onChange={(e) =>
                  onSave(
                    profiles.map((item) =>
                      item.id === active.id ? { ...item, targetAge: Number(e.target.value) } : item,
                    ),
                  )
                }
              />
            </label>
            <label className="text-sm font-semibold">
              Max Value (€)
              <Input
                type="number"
                value={active.maxValue}
                onChange={(e) =>
                  onSave(
                    profiles.map((item) =>
                      item.id === active.id ? { ...item, maxValue: Number(e.target.value) } : item,
                    ),
                  )
                }
              />
            </label>
            {Object.entries(active.weights).map(([key, value]) => (
              <label key={key} className="text-sm font-semibold capitalize">
                {key} Weight
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={value}
                  onChange={(e) =>
                    onSave(
                      profiles.map((item) =>
                        item.id === active.id
                          ? { ...item, weights: { ...item.weights, [key]: Number(e.target.value) } }
                          : item,
                      ),
                    )
                  }
                />
              </label>
            ))}
          </div>
          <FitResults profile={active} players={players} candidates={candidates} />
          <Button
            className="mt-4"
            size="xs"
            variant="ghost"
            onClick={() => onSave(profiles.filter((item) => item.id !== active.id))}
          >
            Delete Fit Profile
          </Button>
        </>
      ) : (
        <StatusState
          className="mt-4"
          title="No fit profile yet"
          description="Create one to rank players against your recruitment strategy."
        />
      )}
    </section>
  )
}

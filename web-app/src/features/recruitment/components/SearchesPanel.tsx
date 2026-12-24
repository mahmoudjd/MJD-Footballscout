"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Text } from "@/components/ui/text"
import { pickerPositions } from "@/features/players/lib/player-picker"
import { matchesSearch } from "@/features/recruitment/recruitment-tools"
import { cn } from "@/lib/cn"
import type { PlayerType } from "@/lib/types/player"
import type { SavedRecruitmentSearchType } from "@/lib/types/recruitment"

const searchPositionOptions = [
  { value: "", label: "All" },
  ...pickerPositions.map((value) => ({ value, label: value })),
]

export function SearchesPanel({
  players,
  searches,
  onSave,
}: {
  players: PlayerType[]
  searches: SavedRecruitmentSearchType[]
  onSave: (items: SavedRecruitmentSearchType[]) => void
}) {
  const [name, setName] = useState("")
  const [position, setPosition] = useState("")
  const [minElo, setMinElo] = useState(70)
  const [maxAge, setMaxAge] = useState(25)
  const create = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const draft: SavedRecruitmentSearchType = {
      id: crypto.randomUUID(),
      name: name.trim(),
      position,
      minAge: null,
      maxAge,
      minElo,
      maxElo: null,
      maxValue: null,
      alertsEnabled: true,
      lastMatchCount: 0,
    }
    const count = players.filter((player) => matchesSearch(player, draft)).length
    onSave([...searches, { ...draft, lastMatchCount: count }])
    setName("")
  }
  return (
    <section>
      <Text as="h2" variant="h2" weight="extrabold">
        Saved Searches & Alerts
      </Text>
      <Text as="p" variant="body" tone="muted">
        Keep repeatable talent filters and see when the matching pool changes.
      </Text>
      <form
        onSubmit={create}
        className="mt-5 grid items-end gap-3 rounded-xl border border-stone-200 bg-emerald-50/35 p-3 sm:p-4 md:grid-cols-4 xl:grid-cols-[1fr_12rem_9rem_9rem_auto]"
      >
        <label className="text-sm font-semibold">
          Search Name
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="U23 high-ELO forwards…"
            autoComplete="off"
          />
        </label>
        <div className="space-y-1.5">
          <label htmlFor="saved-search-position" className="block text-sm font-semibold">
            Position
          </label>
          <Select
            id="saved-search-position"
            value={position}
            onValueChange={setPosition}
            options={searchPositionOptions}
            ariaLabel="Search position"
          />
        </div>
        <label className="text-sm font-semibold">
          Min ELO
          <Input type="number" value={minElo} onChange={(e) => setMinElo(Number(e.target.value))} />
        </label>
        <label className="text-sm font-semibold">
          Max Age
          <Input type="number" value={maxAge} onChange={(e) => setMaxAge(Number(e.target.value))} />
        </label>
        <Button type="submit" disabled={!name.trim()}>
          Save Search
        </Button>
      </form>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {searches.map((search) => {
          const count = players.filter((player) => matchesSearch(player, search)).length
          const delta = count - search.lastMatchCount
          return (
            <article key={search.id} className="rounded-xl border border-stone-200 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <Text as="h3" variant="title" weight="bold">
                    {search.name}
                  </Text>
                  <Text as="p" variant="caption" tone="muted">
                    {search.position || "All positions"} · ELO ≥ {search.minElo ?? "Any"} · Age ≤{" "}
                    {search.maxAge ?? "Any"}
                  </Text>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-1 text-xs font-bold",
                    delta > 0 ? "bg-lime-100 text-emerald-700" : "bg-stone-100 text-stone-600",
                  )}
                >
                  {delta > 0 ? `+${delta} new` : `${count} matches`}
                </span>
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    onSave(
                      searches.map((item) =>
                        item.id === search.id ? { ...item, lastMatchCount: count } : item,
                      ),
                    )
                  }
                >
                  Refresh Alert
                </Button>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => onSave(searches.filter((item) => item.id !== search.id))}
                >
                  Delete
                </Button>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

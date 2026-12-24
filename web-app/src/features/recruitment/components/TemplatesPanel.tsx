"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { StatusState } from "@/components/ui/status-state"
import { Text } from "@/components/ui/text"
import { pickerPositions } from "@/features/players/lib/player-picker"
import type { RecruitmentTemplateType } from "@/lib/types/recruitment"

const positionGroups = ["All", ...pickerPositions] as const
const positionGroupOptions = positionGroups.map((value) => ({ value, label: value }))

export function TemplatesPanel({
  templates,
  onSave,
}: {
  templates: RecruitmentTemplateType[]
  onSave: (items: RecruitmentTemplateType[]) => void
}) {
  const [name, setName] = useState("")
  const [position, setPosition] = useState<(typeof positionGroups)[number]>("All")
  const create = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    onSave([
      ...templates,
      {
        id: crypto.randomUUID(),
        name: name.trim(),
        positionGroup: position,
        criteria: [
          { id: crypto.randomUUID(), label: "Technical", weight: 30 },
          { id: crypto.randomUUID(), label: "Tactical", weight: 30 },
          { id: crypto.randomUUID(), label: "Physical", weight: 20 },
          { id: crypto.randomUUID(), label: "Mental", weight: 20 },
        ],
      },
    ])
    setName("")
  }
  return (
    <section>
      <Text as="h2" variant="h2" weight="extrabold">
        Custom Scouting Templates
      </Text>
      <Text as="p" variant="body" tone="muted">
        Standardize evaluations with position-specific weighted criteria.
      </Text>
      <form
        onSubmit={create}
        className="mt-5 grid items-end gap-3 rounded-xl border border-stone-200 bg-emerald-50/35 p-3 sm:grid-cols-[1fr_14rem_auto] sm:p-4"
      >
        <label className="text-sm font-semibold">
          Template Name
          <Input
            name="template-name"
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ball-playing centre-back…"
          />
        </label>
        <div className="space-y-1.5">
          <label htmlFor="template-position" className="block text-sm font-semibold">
            Position
          </label>
          <Select
            id="template-position"
            value={position}
            onValueChange={(value) => setPosition(value as typeof position)}
            options={positionGroupOptions}
            ariaLabel="Template position"
          />
        </div>
        <Button type="submit" disabled={!name.trim()}>
          Create Template
        </Button>
      </form>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {templates.map((template) => (
          <article
            key={template.id}
            className="rounded-xl border border-stone-200 bg-emerald-50/40 p-4"
          >
            <div className="flex justify-between gap-3">
              <div>
                <Text as="h3" variant="title" weight="bold">
                  {template.name}
                </Text>
                <Text as="p" variant="caption" tone="muted">
                  {template.positionGroup}
                </Text>
              </div>
              <Button
                size="xs"
                variant="ghost"
                onClick={() => onSave(templates.filter((item) => item.id !== template.id))}
              >
                Delete
              </Button>
            </div>
            <div className="mt-3 space-y-2">
              {template.criteria.map((criterion) => (
                <label
                  key={criterion.id}
                  className="grid grid-cols-[1fr_5rem] items-center gap-2 text-sm"
                >
                  <span>{criterion.label}</span>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={criterion.weight}
                    aria-label={`${criterion.label} weight`}
                    onChange={(e) =>
                      onSave(
                        templates.map((item) =>
                          item.id === template.id
                            ? {
                                ...item,
                                criteria: item.criteria.map((entry) =>
                                  entry.id === criterion.id
                                    ? { ...entry, weight: Number(e.target.value) }
                                    : entry,
                                ),
                              }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
              ))}
            </div>
          </article>
        ))}
      </div>
      {!templates.length ? (
        <StatusState
          className="mt-4"
          title="No templates yet"
          description="Create a reusable evaluation framework above."
        />
      ) : null}
    </section>
  )
}

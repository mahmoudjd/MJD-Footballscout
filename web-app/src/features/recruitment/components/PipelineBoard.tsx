"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { DocumentTextIcon } from "@heroicons/react/24/outline"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Button } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { PlayerPortrait } from "@/components/ui/player-portrait"
import { Select } from "@/components/ui/select"
import { Text } from "@/components/ui/text"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/cn"
import type {
  RecruitmentCandidateInputType,
  RecruitmentCandidateType,
  RecruitmentPriorityType,
  RecruitmentStageType,
} from "@/lib/types/recruitment"

export const stages: Array<{ value: RecruitmentStageType; label: string; description: string }> = [
  { value: "discovered", label: "Discovered", description: "Newly identified targets" },
  { value: "video_review", label: "Video Review", description: "Desk & video assessment" },
  { value: "live_scouting", label: "Live Scouting", description: "In-person observation" },
  { value: "shortlist", label: "Shortlist", description: "Validated candidates" },
  { value: "approval", label: "Approval", description: "Decision-maker review" },
  { value: "negotiation", label: "Negotiation", description: "Active deal process" },
  { value: "rejected", label: "Rejected", description: "Closed candidates" },
]
const priorityOptions = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
]
const priorityTone: Record<RecruitmentPriorityType, "neutral" | "amber" | "rose" | "danger"> = {
  low: "neutral",
  medium: "amber",
  high: "rose",
  critical: "danger",
}
const dateFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" })

type SaveCandidate = (
  candidate: RecruitmentCandidateType,
  changes: Partial<RecruitmentCandidateInputType>,
) => Promise<boolean>

function CandidateCard({
  candidate,
  onOpen,
  onDragStart,
  onDragEnd,
}: {
  candidate: RecruitmentCandidateType
  onOpen: () => void
  onDragStart: () => void
  onDragEnd: () => void
}) {
  const { player, deadline } = candidate
  const name = player?.name || "Unavailable player"
  const isOverdue = deadline !== null && deadline.getTime() < Date.now()
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Open ${name}`}
      draggable
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return
        event.preventDefault()
        onOpen()
      }}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = "move"
        // Firefox only starts a drag that carries data.
        event.dataTransfer.setData("text/plain", name)
        onDragStart()
      }}
      onDragEnd={onDragEnd}
      className="cursor-grab rounded-xl border border-stone-200 bg-white p-3 hover:border-emerald-800/30 focus-visible:outline-3 focus-visible:outline-[#3888fa] active:cursor-grabbing"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <PlayerPortrait
          image={player?.image}
          name={name}
          sizes="36px"
          className="w-9 rounded-lg text-xs"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-emerald-950">{name}</p>
          <p className="truncate text-xs text-stone-500">
            {player?.position || "Unknown position"} ·{" "}
            {player?.currentClub || player?.country || "No club"}
          </p>
        </div>
        <span className="shrink-0 rounded-[5px] bg-[#e3f6eb] px-1.5 py-0.5 text-xs font-bold text-[#00673e] tabular-nums">
          {player?.elo || "—"}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <Chip tone={priorityTone[candidate.priority]} size="xs" className="capitalize">
          {candidate.priority}
        </Chip>
        {deadline ? (
          <Chip tone={isOverdue ? "danger" : "neutral"} size="xs">
            {isOverdue ? "Overdue" : "Due"} {dateFormatter.format(deadline)}
          </Chip>
        ) : null}
        {candidate.assignee ? (
          <Chip tone="neutral" size="xs" className="max-w-full">
            <span className="truncate">{candidate.assignee}</span>
          </Chip>
        ) : null}
        {candidate.notes ? (
          <DocumentTextIcon className="h-4 w-4 text-stone-500" role="img" aria-label="Has notes" />
        ) : null}
      </div>
    </div>
  )
}

function CandidateDetails({
  candidate,
  onSave,
  onRemove,
  onClose,
}: {
  candidate: RecruitmentCandidateType
  onSave: SaveCandidate
  onRemove: () => void
  onClose: () => void
}) {
  const { player } = candidate
  const [stage, setStage] = useState(candidate.stage)
  const [priority, setPriority] = useState(candidate.priority)
  const [assignee, setAssignee] = useState(candidate.assignee)
  const [deadline, setDeadline] = useState(candidate.deadline?.toISOString().slice(0, 10) ?? "")
  const [notes, setNotes] = useState(candidate.notes)
  const [saving, setSaving] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    const saved = await onSave(candidate, {
      stage,
      priority,
      assignee,
      deadline: deadline ? new Date(`${deadline}T12:00:00`) : null,
      notes,
    })
    setSaving(false)
    // Keep the form open after an error, so nothing typed is lost.
    if (saved) onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{player?.name || "Unavailable player"}</DialogTitle>
          <DialogDescription>
            {player?.position || "Unknown position"} ·{" "}
            {player?.currentClub || player?.country || "No club"} · ELO {player?.elo || "—"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
          <FormField label="Stage" htmlFor="candidate-stage">
            <Select
              id="candidate-stage"
              value={stage}
              onValueChange={(value) => setStage(value as RecruitmentStageType)}
              options={stages}
              ariaLabel="Stage"
            />
          </FormField>
          <FormField label="Priority" htmlFor="candidate-priority">
            <Select
              id="candidate-priority"
              value={priority}
              onValueChange={(value) => setPriority(value as RecruitmentPriorityType)}
              options={priorityOptions}
              ariaLabel="Priority"
            />
          </FormField>
          <FormField label="Assignee" htmlFor="candidate-assignee">
            <Input
              id="candidate-assignee"
              value={assignee}
              onChange={(event) => setAssignee(event.target.value)}
              placeholder="Scout name…"
              autoComplete="off"
              maxLength={80}
            />
          </FormField>
          <FormField label="Deadline" htmlFor="candidate-deadline">
            <Input
              id="candidate-deadline"
              type="date"
              value={deadline}
              onChange={(event) => setDeadline(event.target.value)}
            />
          </FormField>
          <FormField label="Notes" htmlFor="candidate-notes" className="sm:col-span-2">
            <Textarea
              id="candidate-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add decision context…"
              autoComplete="off"
              maxLength={3000}
              rows={4}
            />
          </FormField>
          <DialogFooter className="mt-1 sm:col-span-2">
            <Button
              variant="ghost"
              className="mr-auto text-[#b42230] hover:bg-[#fff5f6] hover:text-[#b42230]"
              disabled={saving}
              onClick={onRemove}
            >
              Remove
            </Button>
            {player ? (
              <Link
                href={`/players/${player._id}`}
                className="px-3 py-2 text-sm font-semibold text-emerald-700 hover:underline"
              >
                View profile
              </Link>
            ) : null}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function PipelineBoard({
  candidates,
  onAdd,
  onSave,
  onRemove,
}: {
  candidates: RecruitmentCandidateType[]
  onAdd: (stage: RecruitmentStageType) => void
  onSave: SaveCandidate
  onRemove: (candidate: RecruitmentCandidateType) => void
}) {
  const [draggedId, setDraggedId] = useState("")
  const [overStage, setOverStage] = useState<RecruitmentStageType | null>(null)
  const [openId, setOpenId] = useState("")
  const dragged = candidates.find((candidate) => candidate._id === draggedId)
  const opened = candidates.find((candidate) => candidate._id === openId)

  const endDrag = () => {
    setDraggedId("")
    setOverStage(null)
  }

  return (
    <section aria-labelledby="pipeline-title" className="space-y-4 pb-4">
      <div>
        <Text id="pipeline-title" as="h2" variant="h2" weight="extrabold">
          Pipeline
        </Text>
        <Text as="p" variant="body" tone="muted" className="mt-1">
          Drag a player to another stage, or open the card to edit it.
        </Text>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-4">
        {stages.map((stage) => {
          const items = candidates.filter((candidate) => candidate.stage === stage.value)
          return (
            <section
              key={stage.value}
              aria-labelledby={`stage-${stage.value}`}
              onDragOver={(event) => {
                if (!dragged) return
                event.preventDefault()
                setOverStage(stage.value)
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null))
                  setOverStage(null)
              }}
              onDrop={(event) => {
                event.preventDefault()
                if (dragged && dragged.stage !== stage.value)
                  void onSave(dragged, { stage: stage.value })
                endDrag()
              }}
              className={cn(
                "min-w-0 rounded-xl border border-stone-200 bg-[#f5f7f6] p-3",
                overStage === stage.value &&
                  dragged?.stage !== stage.value &&
                  "border-emerald-700 bg-emerald-50",
              )}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3
                  id={`stage-${stage.value}`}
                  className="font-display text-[20px] leading-none font-bold uppercase"
                >
                  {stage.label} <span className="text-stone-500 tabular-nums">{items.length}</span>
                </h3>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Add players to ${stage.label}`}
                  onClick={() => onAdd(stage.value)}
                >
                  <OutlineIcons.PlusIcon className="h-5 w-5" aria-hidden="true" />
                </Button>
              </div>
              {/* Limited height keeps the other stages within reach while dragging. */}
              <div className="space-y-2 sm:-m-1 sm:max-h-96 sm:overflow-y-auto sm:p-1">
                {items.map((candidate) => (
                  <CandidateCard
                    key={candidate._id}
                    candidate={candidate}
                    onOpen={() => setOpenId(candidate._id)}
                    onDragStart={() => setDraggedId(candidate._id)}
                    onDragEnd={endDrag}
                  />
                ))}
                {!items.length ? (
                  <Text
                    as="p"
                    variant="caption"
                    tone="muted"
                    className="rounded-[9px] border border-dashed border-stone-300 p-4 text-center"
                  >
                    {stage.description}
                  </Text>
                ) : null}
              </div>
            </section>
          )
        })}
      </div>
      {opened ? (
        <CandidateDetails
          key={opened._id}
          candidate={opened}
          onSave={onSave}
          onClose={() => setOpenId("")}
          onRemove={() => {
            setOpenId("")
            onRemove(opened)
          }}
        />
      ) : null}
    </section>
  )
}

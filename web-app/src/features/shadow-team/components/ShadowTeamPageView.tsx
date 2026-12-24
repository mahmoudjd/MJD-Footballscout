"use client"

import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { useRef, useState } from "react"
import { PlusIcon, TrashIcon } from "@heroicons/react/24/outline"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { PageContainer } from "@/components/ui/page-container"
import { Panel } from "@/components/ui/panel"
import { Select } from "@/components/ui/select"
import { StatsCard } from "@/components/ui/stats-card"
import { StatusState } from "@/components/ui/status-state"
import { useToast } from "@/lib/hooks/useToast"
import type {
  ShadowTeamAssignmentType,
  ShadowTeamDetailType,
  ShadowTeamSlotType,
} from "@/lib/types/shadow-team"
import {
  useShadowTeamMutations,
  useShadowTeamQuery,
  useShadowTeamsQuery,
} from "../hooks/useShadowTeams"
import { editLineup, playersAt } from "../lineup"
import { FormationPitch } from "./FormationPitch"
import { NewSquad } from "./NewSquad"
import { PositionEditor } from "./PositionEditor"

const currency = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  notation: "compact",
  maximumFractionDigits: 1,
})

function SquadBoard({
  team,
  saving,
  onSave,
  onDelete,
}: {
  team: ShadowTeamDetailType
  saving: boolean
  onSave: (assignments: ShadowTeamAssignmentType[], onSuccess: () => void) => void
  onDelete: () => void
}) {
  const { slots, assignments, analytics } = team
  const [selectedId, setSelectedId] = useState(
    () => slots.find((slot) => !playersAt(assignments, slot.id).length)?.id,
  )
  const selected = slots.find((slot) => slot.id === selectedId) ?? slots[0]
  const [pickerOpen, setPickerOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement | null>(null)
  function selectPosition(slot: ShadowTeamSlotType, button: HTMLButtonElement) {
    if (saving) return
    setSelectedId(slot.id)
    if (!window.matchMedia("(min-width: 64rem)").matches) {
      trigger.current = button
      setPickerOpen(true)
    }
  }

  const editor = (
    <PositionEditor
      key={selected.id}
      team={team}
      slot={selected}
      onSelect={(slot) => setSelectedId(slot.id)}
      saving={saving}
      onEdit={(action, id) => {
        const updated = editLineup(assignments, selected.id, action, id)
        if (updated === assignments || saving) return
        onSave(updated, () => {
          if (action === "add") setPickerOpen(false)
        })
      }}
    />
  )

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(23rem,1fr)]">
      <div className="min-w-0">
        <Panel spacing="compact">
          <div className="mb-3 flex items-center gap-3">
            <h2 className="truncate" title={team.name}>
              {team.name}
            </h2>
            <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-1 text-sm font-bold text-emerald-700">
              {team.formation}
            </span>
            <Button
              className="ml-auto shrink-0 hover:bg-red-50 hover:text-red-700"
              variant="ghost"
              size="icon-sm"
              aria-label="Delete squad"
              title="Delete squad"
              disabled={saving}
              onClick={onDelete}
            >
              <TrashIcon aria-hidden className="size-5" />
            </Button>
          </div>
          <p className="mb-3 text-sm text-stone-600">
            {analytics.missingPositions.length
              ? "Select + to add a player."
              : "Select a player to manage alternatives."}
          </p>
          <FormationPitch
            team={team}
            selected={selected}
            onSelect={selectPosition}
            saving={saving}
          />
          <div className="mt-3 flex items-center gap-3 text-xs">
            <span className="font-bold">
              {analytics.filledSlots} / {analytics.totalSlots} starters
            </span>
            <div className="flex flex-1 gap-1" aria-hidden>
              {slots.map((slot, i) => (
                <span
                  key={slot.id}
                  className={
                    i < analytics.filledSlots
                      ? "h-1.5 flex-1 rounded bg-emerald-600"
                      : "h-1.5 flex-1 rounded bg-stone-200"
                  }
                />
              ))}
            </div>
            <span className="text-stone-500">
              {analytics.missingPositions.length
                ? analytics.missingPositions.length + " open"
                : "Lineup complete"}
            </span>
          </div>
          {analytics.duplicatePlayers.length > 0 && (
            <p className="mt-3 text-sm text-amber-800">
              Duplicate assignments at{" "}
              {analytics.duplicatePlayers
                .map((item) => item.slotIds.join(" / ").toUpperCase())
                .join(", ")}
            </p>
          )}
        </Panel>
        <StatsCard
          className="mt-4 p-4 sm:p-4"
          label="Starting lineup"
          items={[
            { label: "Average age", value: analytics.averageAge?.toFixed(1) ?? "—" },
            {
              label: "Squad value",
              value: analytics.totalMarketValue ? currency.format(analytics.totalMarketValue) : "—",
            },
            { label: "Average ELO", value: analytics.averageElo?.toFixed(1) ?? "—" },
            {
              label: "Alternatives",
              value: assignments.reduce(
                (sum, item) => sum + Math.max(0, item.playerIds.length - 1),
                0,
              ),
            },
          ]}
        />
      </div>
      {pickerOpen ? (
        <Dialog open onOpenChange={setPickerOpen}>
          <DialogContent
            size="sm"
            aria-describedby={undefined}
            className="top-auto bottom-0 max-h-[90dvh] w-full -translate-y-0 rounded-b-none border-0 p-0 pb-[env(safe-area-inset-bottom)] sm:bottom-1/2 sm:translate-y-1/2 sm:rounded-xl"
            onOpenAutoFocus={(event) => {
              event.preventDefault()
              if (event.target instanceof HTMLElement) event.target.focus()
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              trigger.current?.focus({ preventScroll: true })
            }}
          >
            <DialogTitle className="sr-only">{selected.label}</DialogTitle>
            {editor}
          </DialogContent>
        </Dialog>
      ) : (
        <div className="hidden min-w-0 lg:sticky lg:top-24 lg:block">{editor}</div>
      )}
    </div>
  )
}

export function ShadowTeamPageView() {
  const { status, data: session } = useSession()
  const signedIn = Boolean(session?.user?.id)
  const toast = useToast()
  const teamsQuery = useShadowTeamsQuery(signedIn)
  const teams = teamsQuery.data ?? []
  const [selectedId, setSelectedId] = useState("")
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const teamId = teams.find((team) => team._id === selectedId)?._id ?? teams[0]?._id ?? ""
  const details = useShadowTeamQuery(teamId, signedIn && !creating)
  const team = details.data
  const { create, update, remove } = useShadowTeamMutations()
  const busy = update.isPending || remove.isPending
  const showBoard = signedIn && Boolean(teamId) && !creating

  return (
    <PageContainer spacing="compact" className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1>Squad builder</h1>
        {showBoard && (
          <div className="flex max-w-full items-center gap-2 max-sm:contents">
            {teams.length > 1 && (
              <div className="min-w-0 max-sm:order-last max-sm:w-full sm:w-64">
                <Select
                  ariaLabel="Select squad"
                  value={teamId}
                  disabled={busy}
                  onValueChange={setSelectedId}
                  triggerClassName="[&>span:first-child]:truncate"
                  options={teams.map((item) => ({
                    value: item._id,
                    label: item.name + " · " + item.formation,
                  }))}
                />
              </div>
            )}
            <Button size="sm" disabled={busy} onClick={() => setCreating(true)}>
              <PlusIcon aria-hidden className="size-4" />
              New squad
            </Button>
          </div>
        )}
      </header>
      {status === "loading" || teamsQuery.isLoading ? (
        <LoadingSkeleton layout="squad" label="Loading squads" />
      ) : !signedIn ? (
        <NewSquad />
      ) : teamsQuery.isError ? (
        <StatusState
          tone="error"
          title="Could not load squads"
          action={<Button onClick={() => teamsQuery.refetch()}>Retry</Button>}
        />
      ) : !showBoard ? (
        <NewSquad
          pending={create.isPending}
          onCancel={teamId ? () => setCreating(false) : undefined}
          onCreate={(input) =>
            create.mutate(input, {
              onSuccess: (created) => {
                setSelectedId(created._id)
                setCreating(false)
                toast.success("Squad created")
              },
              onError: () => toast.error("Squad could not be created"),
            })
          }
        />
      ) : details.isError ? (
        <StatusState
          tone="error"
          title="Could not load formation"
          action={<Button onClick={() => details.refetch()}>Retry</Button>}
        />
      ) : !team ? (
        <LoadingSkeleton layout="squad" label="Loading formation" />
      ) : (
        <>
          <SquadBoard
            key={team._id}
            team={team}
            saving={busy}
            onDelete={() => setDeleting(true)}
            onSave={(assignments, onSuccess) =>
              update.mutate(
                {
                  teamId: team._id,
                  payload: { name: team.name, formation: team.formation, assignments },
                },
                { onSuccess, onError: () => toast.error("Squad could not be updated") },
              )
            }
          />
          <ConfirmDialog
            open={deleting}
            onOpenChange={(open) => {
              if (!remove.isPending) setDeleting(open)
            }}
            title="Delete squad?"
            description={
              "“" + team.name + "” and its position assignments will be permanently removed."
            }
            confirmLabel="Delete squad"
            isConfirming={remove.isPending}
            onConfirm={() =>
              remove.mutate(team._id, {
                onSuccess: () => {
                  setDeleting(false)
                  setSelectedId("")
                  toast.success("Squad deleted")
                },
                onError: () => toast.error("Squad could not be deleted"),
              })
            }
          />
        </>
      )}
    </PageContainer>
  )
}

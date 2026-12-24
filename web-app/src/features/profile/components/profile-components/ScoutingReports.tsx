"use client"

import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { FormEvent, useEffect, useMemo, useState } from "react"
import { useSession } from "next-auth/react"
import { useQueryClient } from "@tanstack/react-query"
import { CardSection, DetailList } from "@/components/ui/detail-list"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { StatusState } from "@/components/ui/status-state"
import { usePlayerReportsQuery } from "@/features/players/hooks/usePlayerReportsQuery"
import { useUpsertPlayerReportMutation } from "@/features/players/hooks/useUpsertPlayerReportMutation"
import { useDeleteScoutingReportMutation } from "@/features/players/hooks/useDeleteScoutingReportMutation"
import { useToast } from "@/lib/hooks/useToast"
import { Select } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Text } from "@/components/ui/text"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { queryKeys } from "@/lib/react-query/query-keys"
import { FormField } from "@/components/ui/form-field"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

const reportDateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
})

interface ScoutingReportsProps {
  playerId: string
}

interface ReportFormState {
  rating: string
  decision: "watch" | "sign" | "reject"
  strengths: string
  weaknesses: string
  notes: string
}

const defaultForm: ReportFormState = {
  rating: "7",
  decision: "watch",
  strengths: "",
  weaknesses: "",
  notes: "",
}

function toTagList(raw: string) {
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
}

export default function ScoutingReports({ playerId }: ScoutingReportsProps) {
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [form, setForm] = useState<ReportFormState>(defaultForm)
  const [ratingError, setRatingError] = useState("")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const reportsQuery = usePlayerReportsQuery(playerId)
  const reports = useMemo(() => reportsQuery.data?.reports ?? [], [reportsQuery.data?.reports])
  const ownReport = useMemo(
    () => reports.find((report) => report.userId === session?.user?.id),
    [reports, session?.user?.id],
  )

  useEffect(() => {
    if (!ownReport) {
      setForm(defaultForm)
      return
    }
    setForm({
      rating: String(ownReport.rating),
      decision: ownReport.decision,
      strengths: ownReport.strengths.join(", "),
      weaknesses: ownReport.weaknesses.join(", "),
      notes: ownReport.notes || "",
    })
  }, [ownReport])

  const refetchReports = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.players.reports(playerId) })
  }

  const upsertMutation = useUpsertPlayerReportMutation({
    onSuccess: async () => {
      await refetchReports()
      toast.success("Scouting report saved")
    },
    onError: () => toast.error("Failed to save scouting report"),
  })

  const deleteMutation = useDeleteScoutingReportMutation({
    onSuccess: async () => {
      await refetchReports()
      toast.success("Scouting report deleted")
    },
    onError: () => toast.error("Failed to delete scouting report"),
  })
  const isMutating = upsertMutation.isPending || deleteMutation.isPending

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const rating = Number(form.rating)
    if (!Number.isFinite(rating) || rating < 1 || rating > 10) {
      setRatingError("Enter a rating between 1 and 10.")
      return
    }
    setRatingError("")
    upsertMutation.mutate({
      playerId,
      report: {
        rating,
        decision: form.decision,
        strengths: toTagList(form.strengths),
        weaknesses: toTagList(form.weaknesses),
        notes: form.notes.trim(),
      },
    })
  }

  return (
    <section className="space-y-4">
      {reportsQuery.isLoading ? (
        <LoadingSkeleton layout="summary" label="Loading scouting reports" />
      ) : reportsQuery.isError ? (
        <StatusState tone="error" title="Scouting reports unavailable" />
      ) : (
        <div className="grid gap-[26px] lg:grid-cols-[minmax(0,1.9fr)_minmax(312px,1fr)]">
          <CardSection title="Scouting report">
            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Rating" htmlFor="report-rating" error={ratingError} required>
                  <Input
                    id="report-rating"
                    name="rating"
                    type="number"
                    min={1}
                    max={10}
                    value={form.rating}
                    onChange={(event) => {
                      setRatingError("")
                      setForm((current) => ({ ...current, rating: event.target.value }))
                    }}
                    placeholder="Example: 8…"
                    inputMode="numeric"
                    autoComplete="off"
                    aria-invalid={Boolean(ratingError)}
                    aria-describedby={ratingError ? "report-rating-error" : undefined}
                  />
                </FormField>
                <FormField label="Decision" htmlFor="report-decision" required>
                  <Select
                    id="report-decision"
                    name="decision"
                    ariaLabel="Decision"
                    placeholder="Select Decision…"
                    value={form.decision}
                    onValueChange={(value) =>
                      setForm((current) => ({
                        ...current,
                        decision: value as ReportFormState["decision"],
                      }))
                    }
                    options={[
                      { value: "watch", label: "Watch" },
                      { value: "sign", label: "Sign" },
                      { value: "reject", label: "Reject" },
                    ]}
                  />
                </FormField>
              </div>
              <FormField
                label="Strengths"
                htmlFor="report-strengths"
                hint="Separate multiple strengths with commas."
              >
                <Input
                  id="report-strengths"
                  name="strengths"
                  value={form.strengths}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, strengths: event.target.value }))
                  }
                  placeholder="Example: Pace, positioning…"
                  autoComplete="off"
                />
              </FormField>
              <FormField
                label="Weaknesses"
                htmlFor="report-weaknesses"
                hint="Separate multiple weaknesses with commas."
              >
                <Input
                  id="report-weaknesses"
                  name="weaknesses"
                  value={form.weaknesses}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, weaknesses: event.target.value }))
                  }
                  placeholder="Example: Aerial duels…"
                  autoComplete="off"
                />
              </FormField>
              <FormField label="Notes" htmlFor="report-notes">
                <Textarea
                  id="report-notes"
                  name="notes"
                  value={form.notes}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, notes: event.target.value }))
                  }
                  placeholder="Add your scouting observations…"
                  className="h-28"
                  autoComplete="off"
                />
              </FormField>
              <div className="flex flex-wrap-reverse items-center justify-between gap-2">
                {ownReport ? (
                  <Button
                    type="button"
                    onClick={() => setDeleteDialogOpen(true)}
                    variant="outline"
                    className="text-danger hover:bg-danger-subtle"
                    disabled={isMutating}
                  >
                    <OutlineIcons.TrashIcon className="h-4 w-4" aria-hidden="true" />
                    {deleteMutation.isPending ? "Deleting…" : "Delete report"}
                  </Button>
                ) : (
                  <span />
                )}
                <Button type="submit" variant="primary" disabled={isMutating}>
                  <OutlineIcons.CheckIcon className="h-4 w-4" aria-hidden="true" />
                  {upsertMutation.isPending ? "Saving…" : "Save report"}
                </Button>
              </div>
            </form>
          </CardSection>

          <div className="space-y-[26px]">
            <CardSection title="Report summary">
              <DetailList
                items={[
                  { label: "Reports", value: reportsQuery.data?.summary.totalReports || 0 },
                  {
                    label: "Average rating",
                    value:
                      reportsQuery.data?.summary.averageRating != null
                        ? `${reportsQuery.data.summary.averageRating} / 10`
                        : "-",
                  },
                  { label: "Watch", value: reportsQuery.data?.summary.decisions.watch || 0 },
                  { label: "Sign", value: reportsQuery.data?.summary.decisions.sign || 0 },
                  { label: "Reject", value: reportsQuery.data?.summary.decisions.reject || 0 },
                ]}
              />
            </CardSection>

            <CardSection title="All reports">
              {reports.length === 0 ? (
                <p className="text-sm text-stone-500">
                  No scouting reports yet. Create the first evaluation for this player.
                </p>
              ) : (
                <div className="divide-y divide-stone-200">
                  {reports.map((report) => (
                    <article key={report._id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Text as="p" weight="bold" className="text-emerald-950 tabular-nums">
                          Rating {report.rating}/10 • {report.decision.toUpperCase()}
                        </Text>
                        <Text as="p" variant="caption" tone="subtle">
                          Updated {reportDateFormatter.format(new Date(report.updatedAt))}
                        </Text>
                      </div>
                      <Text as="p" className="mt-2 break-words text-stone-600">
                        {report.notes || "No notes provided."}
                      </Text>
                      {report.strengths.length > 0 || report.weaknesses.length > 0 ? (
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <Text as="p" variant="caption" tone="muted">
                            <Text
                              as="span"
                              variant="caption"
                              weight="semibold"
                              className="text-stone-700"
                            >
                              Strengths:
                            </Text>{" "}
                            {report.strengths.join(", ") || "-"}
                          </Text>
                          <Text as="p" variant="caption" tone="muted">
                            <Text
                              as="span"
                              variant="caption"
                              weight="semibold"
                              className="text-stone-700"
                            >
                              Weaknesses:
                            </Text>{" "}
                            {report.weaknesses.join(", ") || "-"}
                          </Text>
                        </div>
                      ) : null}
                    </article>
                  ))}
                </div>
              )}
            </CardSection>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete scouting report?"
        description="This permanently removes your evaluation for this player."
        confirmLabel="Delete report"
        onConfirm={() => {
          if (!ownReport) return
          deleteMutation.mutate(
            { reportId: ownReport._id },
            { onSuccess: () => setDeleteDialogOpen(false) },
          )
        }}
        isConfirming={deleteMutation.isPending}
      />
    </section>
  )
}

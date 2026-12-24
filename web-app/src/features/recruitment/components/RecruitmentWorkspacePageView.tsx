"use client"

import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { useMemo, useState } from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { Button, buttonVariants } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { LoginRequiredState } from "@/components/ui/login-required-state"
import { PageContainer } from "@/components/ui/page-container"
import { Panel } from "@/components/ui/panel"
import { SectionHeader } from "@/components/ui/section-header"
import { StatusState } from "@/components/ui/status-state"
import { StatsCard } from "@/components/ui/stats-card"
import { PlayerPicker } from "@/features/players/components/PlayerPicker"
import { usePlayersQuery } from "@/features/players/hooks/usePlayersQuery"
import { createRecruitmentCandidate } from "@/features/recruitment/api/recruitment-api"
import {
  useRecruitmentCandidates,
  useRecruitmentPipelineMutations,
} from "@/features/recruitment/hooks/useRecruitmentPipeline"
import { useWatchlistsQuery } from "@/features/watchlists/hooks/useWatchlists"
import { useToast } from "@/lib/hooks/useToast"
import { getPipelineMetrics } from "../pipeline-metrics"
import { PipelineBoard, stages } from "@/features/recruitment/components/PipelineBoard"
import { RecruitmentToolsPanel } from "@/features/recruitment/components/RecruitmentToolsPanel"
import type {
  RecruitmentCandidateInputType,
  RecruitmentCandidateType,
  RecruitmentStageType,
} from "@/lib/types/recruitment"

export function RecruitmentWorkspacePageView() {
  const { status, data: session } = useSession()
  const loggedIn = Boolean(session?.user?.id)
  const toast = useToast()
  const candidatesQuery = useRecruitmentCandidates(loggedIn)
  const playersQuery = usePlayersQuery(loggedIn)
  const watchlistsQuery = useWatchlistsQuery(loggedIn)
  const mutations = useRecruitmentPipelineMutations()
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [pickerStage, setPickerStage] = useState(stages[0].value)
  const [candidateToDelete, setCandidateToDelete] = useState<RecruitmentCandidateType | null>(null)
  const candidates = useMemo(() => candidatesQuery.data ?? [], [candidatesQuery.data])
  const candidatePlayerIds = useMemo(
    () => new Set(candidates.map((candidate) => candidate.playerId)),
    [candidates],
  )
  const watchlistPlayerIds = useMemo(
    () => new Set(watchlistsQuery.data?.flatMap((watchlist) => watchlist.playerIds)),
    [watchlistsQuery.data],
  )
  const pipelineMetrics = useMemo(() => getPipelineMetrics(candidates), [candidates])

  const openPicker = (stage: RecruitmentStageType) => {
    setPickerStage(stage)
    setIsPickerOpen(true)
  }

  const saveCandidate = async (
    candidate: RecruitmentCandidateType,
    changes: Partial<RecruitmentCandidateInputType>,
  ) => {
    const { playerId, stage, priority, assignee, deadline, notes } = candidate
    try {
      await mutations.update.mutateAsync({
        id: candidate._id,
        payload: { playerId, stage, priority, assignee, deadline, notes, ...changes },
      })
      return true
    } catch {
      toast.error("Candidate could not be updated")
      return false
    }
  }

  if (status === "loading")
    return (
      <PageContainer>
        <Panel>
          <LoadingSkeleton layout="list" label="Checking session…" />
        </Panel>
      </PageContainer>
    )
  if (!loggedIn)
    return (
      <PageContainer className="space-y-4">
        <SectionHeader
          title="Recruitment"
          description="Manage candidates from discovery to negotiation."
          icon="RocketLaunchIcon"
        />
        <LoginRequiredState level="h2" callbackUrl="/recruitment" />
      </PageContainer>
    )

  return (
    <PageContainer size="wide" className="space-y-6">
      <SectionHeader
        title="Recruitment"
        description="A single decision workspace for scouting ownership, deadlines and candidate progression."
        icon="RocketLaunchIcon"
        badge={`${candidates.length} ${candidates.length === 1 ? "candidate" : "candidates"}`}
        right={
          <>
            <Link href="/players" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Browse players
            </Link>
            <Link
              href="/shadow-team"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Open squad builder
            </Link>
            <Button size="sm" onClick={() => openPicker("discovered")}>
              <OutlineIcons.PlusIcon className="h-4 w-4" aria-hidden="true" />
              Add players
            </Button>
          </>
        }
      />

      <StatsCard
        label="Recruitment overview"
        items={[
          { label: "Active pipeline", value: pipelineMetrics.active },
          { label: "Decision ready", value: pipelineMetrics.decisionReady },
          { label: "Critical priority", value: pipelineMetrics.critical },
          { label: "Due or overdue", value: pipelineMetrics.dueSoon },
        ]}
      />

      <RecruitmentToolsPanel players={playersQuery.data ?? []} candidates={candidates}>
        {candidatesQuery.isLoading ? (
          <Panel>
            <LoadingSkeleton layout="list" label="Loading recruitment pipeline…" />
          </Panel>
        ) : null}
        {candidatesQuery.isError ? (
          <Panel>
            <StatusState
              tone="error"
              title="Pipeline could not be loaded"
              description="Check the backend connection and try again."
            />
          </Panel>
        ) : null}
        {!candidatesQuery.isLoading && !candidatesQuery.isError && !candidates.length ? (
          <Panel>
            <StatusState
              title="Your recruitment pipeline is empty"
              description="Add players to start the process."
            />
          </Panel>
        ) : null}

        {candidates.length ? (
          <PipelineBoard
            candidates={candidates}
            onAdd={openPicker}
            onSave={saveCandidate}
            onRemove={setCandidateToDelete}
          />
        ) : null}
      </RecruitmentToolsPanel>

      <PlayerPicker
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        title={`Add to ${stages.find((stage) => stage.value === pickerStage)?.label}`}
        description="You can move candidates to another stage at any time."
        withPriority
        takenIds={candidatePlayerIds}
        watchlistIds={watchlistPlayerIds}
        onAdd={(playerId, priority) =>
          createRecruitmentCandidate({
            playerId,
            stage: pickerStage,
            priority,
            assignee: "",
            deadline: null,
            notes: "",
          })
        }
        onAdded={() => candidatesQuery.refetch()}
      />

      <ConfirmDialog
        open={Boolean(candidateToDelete)}
        onOpenChange={(open) => !open && setCandidateToDelete(null)}
        title="Remove candidate?"
        description={`${candidateToDelete?.player?.name || "This player"} will be removed from the recruitment pipeline.`}
        confirmLabel="Remove candidate"
        isConfirming={mutations.remove.isPending}
        onConfirm={() =>
          candidateToDelete &&
          mutations.remove.mutate(candidateToDelete._id, {
            onSuccess: () => {
              setCandidateToDelete(null)
              toast.success("Candidate removed")
            },
            onError: () => toast.error("Candidate could not be removed"),
          })
        }
      />
    </PageContainer>
  )
}

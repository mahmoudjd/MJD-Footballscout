"use client"

import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import { useSession } from "next-auth/react"
import { useQueryClient } from "@tanstack/react-query"
import { useWatchlistsQuery } from "@/features/watchlists/hooks/useWatchlistsQuery"
import { useWatchlistQuery } from "@/features/watchlists/hooks/useWatchlistQuery"
import { PlayerPicker } from "@/features/players/components/PlayerPicker"
import {
  useRecruitmentCandidates,
  useRecruitmentPipelineMutations,
} from "@/features/recruitment/hooks/useRecruitmentPipeline"
import { useCreateWatchlistMutation } from "@/features/watchlists/hooks/useCreateWatchlistMutation"
import { useDeleteWatchlistMutation } from "@/features/watchlists/hooks/useDeleteWatchlistMutation"
import { useUpdateWatchlistMutation } from "@/features/watchlists/hooks/useUpdateWatchlistMutation"
import { addPlayerToWatchlist } from "@/features/watchlists/hooks/useAddPlayerToWatchlistMutation"
import { useRemovePlayerFromWatchlistMutation } from "@/features/watchlists/hooks/useRemovePlayerFromWatchlistMutation"
import { useReorderWatchlistPlayersMutation } from "@/features/watchlists/hooks/useReorderWatchlistPlayersMutation"
import { Panel } from "@/components/ui/panel"
import { SectionHeader } from "@/components/ui/section-header"
import { StatusState } from "@/components/ui/status-state"
import PlayersTable from "@/features/players/components/PlayersTable"
import { useToast } from "@/lib/hooks/useToast"
import { PageContainer } from "@/components/ui/page-container"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { WatchlistDetailsSkeleton, WatchlistsPanelSkeleton } from "@/components/ui/skeleton"
import { FeatureGuide } from "@/components/ui/feature-guide"
import { Button } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { cn } from "@/lib/cn"
import { Text } from "@/components/ui/text"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/ui/form-field"
import { Textarea } from "@/components/ui/textarea"
import { LoginRequiredState } from "@/components/ui/login-required-state"
import { watchlistGuideSections } from "@/features/watchlists/components/watchlists-guide"
import { moveItem } from "@/lib/move-item"
import { queryKeys } from "@/lib/react-query/query-keys"

export function WatchlistsPageView({ initialList = "" }: { initialList?: string }) {
  const { status, data: session } = useSession()
  const isLoggedIn = Boolean(session?.user?.id)
  const queryClient = useQueryClient()
  const toast = useToast()

  const [selectedWatchlistId, setSelectedWatchlistId] = useState("")
  const [newName, setNewName] = useState("")
  const [newDescription, setNewDescription] = useState("")
  const [editName, setEditName] = useState("")
  const [editDescription, setEditDescription] = useState("")
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)

  const watchlistsQuery = useWatchlistsQuery(isLoggedIn)
  const watchlistDetailsQuery = useWatchlistQuery(
    selectedWatchlistId,
    isLoggedIn && Boolean(selectedWatchlistId),
  )
  const candidatesQuery = useRecruitmentCandidates(isLoggedIn)
  const pipeline = useRecruitmentPipelineMutations()
  const watchlists = useMemo(() => watchlistsQuery.data ?? [], [watchlistsQuery.data])

  const invalidateWatchlistQueries = async (watchlistId?: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.watchlists.all }),
      ...(watchlistId
        ? [
            queryClient.invalidateQueries({
              queryKey: queryKeys.watchlists.detail(watchlistId),
            }),
          ]
        : []),
    ])
  }

  const createWatchlistMutation = useCreateWatchlistMutation({
    onSuccess: async (created) => {
      await invalidateWatchlistQueries(created._id)
      setSelectedWatchlistId(created._id)
      setNewName("")
      setNewDescription("")
      toast.success("Watchlist created")
    },
    onError: () => toast.error("Failed to create watchlist"),
  })

  const updateWatchlistMutation = useUpdateWatchlistMutation({
    onSuccess: async () => {
      await invalidateWatchlistQueries(selectedWatchlistId)
      toast.success("Watchlist updated")
    },
    onError: () => toast.error("Failed to update watchlist"),
  })

  const deleteWatchlistMutation = useDeleteWatchlistMutation({
    onSuccess: async () => {
      await invalidateWatchlistQueries(selectedWatchlistId)
      setSelectedWatchlistId("")
      toast.success("Watchlist deleted")
    },
    onError: () => toast.error("Failed to delete watchlist"),
  })

  const startRecruiting = (playerId: string) =>
    pipeline.create.mutate(
      {
        playerId,
        stage: "discovered",
        priority: "medium",
        assignee: "",
        deadline: null,
        notes: "",
      },
      {
        onSuccess: () => toast.success("Added to recruitment"),
        onError: () => toast.error("Player could not be added to recruitment"),
      },
    )

  const removePlayerMutation = useRemovePlayerFromWatchlistMutation({
    onSuccess: async () => {
      await invalidateWatchlistQueries(selectedWatchlistId)
      toast.success("Player removed")
    },
    onError: () => toast.error("Failed to remove player"),
  })

  const reorderMutation = useReorderWatchlistPlayersMutation({
    onError: () => toast.error("Failed to reorder players"),
  })

  useEffect(() => {
    if (watchlists.length === 0) return
    if (!selectedWatchlistId || !watchlists.some((item) => item._id === selectedWatchlistId)) {
      setSelectedWatchlistId(
        watchlists.find((list) => list._id === initialList)?._id ?? watchlists[0]._id,
      )
    }
  }, [watchlists, selectedWatchlistId, initialList])

  useEffect(() => {
    const details = watchlistDetailsQuery.data
    if (!details) return
    setEditName(details.name)
    setEditDescription(details.description || "")
  }, [watchlistDetailsQuery.data])

  const selectedWatchlist = watchlistDetailsQuery.data
  const selectedWatchlistName = selectedWatchlist?.name || "this watchlist"
  const hasSelection = Boolean(selectedWatchlistId)

  const takenIds = useMemo(
    () => new Set(watchlistDetailsQuery.data?.playerIds),
    [watchlistDetailsQuery.data?.playerIds],
  )
  const candidateIds = useMemo(
    () => new Set(candidatesQuery.data?.map((candidate) => candidate.playerId)),
    [candidatesQuery.data],
  )

  const canCreate = newName.trim().length > 0
  const canUpdate = Boolean(selectedWatchlist && editName.trim())

  const handleCreateWatchlist = (event: FormEvent) => {
    event.preventDefault()
    if (!canCreate) return
    createWatchlistMutation.mutate({
      name: newName.trim(),
      description: newDescription.trim(),
    })
  }

  const handleUpdateWatchlist = (event: FormEvent) => {
    event.preventDefault()
    if (!selectedWatchlist || !canUpdate) return
    updateWatchlistMutation.mutate({
      watchlistId: selectedWatchlist._id,
      payload: { name: editName.trim(), description: editDescription.trim() },
    })
  }

  const handleDeleteWatchlist = () => {
    if (!selectedWatchlist) return
    setIsDeleteDialogOpen(false)
    deleteWatchlistMutation.mutate({ watchlistId: selectedWatchlist._id })
  }

  const reorderPlayers = (playerId: string, targetId: string) => {
    if (!selectedWatchlist) return
    reorderMutation.mutate({
      watchlistId: selectedWatchlist._id,
      playerIds: moveItem(selectedWatchlist.playerIds, playerId, targetId),
    })
  }

  const handleRemovePlayer = (playerId: string) => {
    if (!selectedWatchlist) return
    removePlayerMutation.mutate({ watchlistId: selectedWatchlist._id, playerId })
  }

  if (status === "loading") {
    return (
      <PageContainer size="default">
        <Panel>
          <LoadingSkeleton layout="watchlists" label="Checking session" />
        </Panel>
      </PageContainer>
    )
  }

  if (!isLoggedIn) {
    return (
      <PageContainer size="default">
        <SectionHeader
          title="Watchlists"
          description="Create multiple scouting boards and track players by strategy."
          icon="HeartIcon"
        />
        <LoginRequiredState
          level="h2"
          callbackUrl="/watchlists"
          description="You need an account to manage personal watchlists."
          className="mt-4"
        />
      </PageContainer>
    )
  }

  return (
    <PageContainer className="space-y-6" size="wide">
      <SectionHeader
        title="Watchlists"
        description="Build custom boards, add players and reorder priorities."
        icon="HeartIcon"
        badge={`${watchlists.length} boards`}
        right={
          <FeatureGuide
            guideId="watchlists"
            title="How Watchlists Work"
            description="Use watchlists to organize targets, prioritize actions, and track scouting progress."
            sections={watchlistGuideSections}
            triggerLabel="Watchlist help"
          />
        }
      />

      <div className="grid grid-cols-1 gap-[26px] lg:grid-cols-[minmax(260px,330px)_minmax(0,1fr)]">
        <Panel className="space-y-5 self-start">
          <Text as="h2" variant="h2">
            My boards
          </Text>

          {watchlistsQuery.isLoading && <WatchlistsPanelSkeleton rows={4} />}
          {watchlistsQuery.isError && (
            <StatusState tone="error" title="Failed to load watchlists" />
          )}

          <div className="divide-y divide-stone-200">
            {watchlists.map((watchlist) => {
              const isActive = selectedWatchlistId === watchlist._id
              return (
                <button
                  key={watchlist._id}
                  type="button"
                  onClick={() => setSelectedWatchlistId(watchlist._id)}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-3 py-3 text-left text-sm first:pt-0 focus-visible:outline-3 focus-visible:outline-[#3888fa]",
                    isActive
                      ? "font-bold text-[#05684e]"
                      : "font-medium text-emerald-950 hover:text-emerald-700",
                  )}
                >
                  <span className="min-w-0 truncate">{watchlist.name}</span>
                  <span className="inline-flex shrink-0 rounded-md bg-[#eef4f1] px-2 py-0.5 text-xs font-semibold text-[#485550] tabular-nums">
                    {watchlist.playerCount || 0}
                  </span>
                </button>
              )
            })}
          </div>

          <form
            className="space-y-3 border-t border-stone-200 pt-5"
            onSubmit={handleCreateWatchlist}
          >
            <Text as="h3" variant="h3">
              New board
            </Text>
            <FormField label="Watchlist Name" htmlFor="new-watchlist-name" required>
              <Input
                id="new-watchlist-name"
                name="watchlistName"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                placeholder="e.g. Summer Targets…"
                autoComplete="off"
                required
              />
            </FormField>
            <FormField
              label="Description"
              htmlFor="new-watchlist-description"
              hint="Optional scouting context for this board."
            >
              <Textarea
                id="new-watchlist-description"
                name="watchlistDescription"
                value={newDescription}
                onChange={(event) => setNewDescription(event.target.value)}
                placeholder="e.g. High-priority midfield targets…"
                autoComplete="off"
                className="h-20"
              />
            </FormField>
            <Button type="submit" variant="primary" fullWidth disabled={!canCreate}>
              <OutlineIcons.PlusIcon className="h-4 w-4" aria-hidden="true" />
              Create board
            </Button>
          </form>
        </Panel>

        <Panel className="min-w-0 space-y-5">
          {!hasSelection ? (
            <StatusState tone="empty" title="No watchlist selected" />
          ) : watchlistDetailsQuery.isLoading ? (
            <WatchlistDetailsSkeleton rows={4} />
          ) : watchlistDetailsQuery.isError || !selectedWatchlist ? (
            <StatusState tone="error" title="Failed to load selected watchlist" />
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Text as="h2" variant="h2">
                    {selectedWatchlist.name}
                  </Text>
                  <Text as="p" variant="body" tone="muted">
                    {selectedWatchlist.players.length} player
                    {selectedWatchlist.players.length !== 1 ? "s" : ""}
                    {selectedWatchlist.players.length > 1 ? (
                      <span className="hidden pointer-fine:inline">
                        {" "}
                        · Drag to change the order
                      </span>
                    ) : null}
                  </Text>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => setIsDeleteDialogOpen(true)}
                    variant="outline"
                    className="text-[#b42230] hover:bg-[#fff5f6]"
                    disabled={deleteWatchlistMutation.isPending}
                  >
                    <OutlineIcons.TrashIcon className="h-4 w-4" aria-hidden="true" />
                    Delete board
                  </Button>
                  <Button onClick={() => setIsPickerOpen(true)}>
                    <OutlineIcons.PlusIcon className="h-4 w-4" aria-hidden="true" />
                    Add players
                  </Button>
                </div>
              </div>

              <details className="group rounded-[9px] border border-stone-200 open:pb-4">
                <summary className="flex min-h-11 cursor-pointer items-center justify-between px-4 text-sm font-semibold text-emerald-700 marker:content-none">
                  Edit board
                  <OutlineIcons.ChevronRightIcon
                    className="h-4 w-4 transition-transform group-open:rotate-90"
                    aria-hidden="true"
                  />
                </summary>
                <form className="space-y-3 px-4" onSubmit={handleUpdateWatchlist}>
                  <FormField label="Watchlist Name" htmlFor="edit-watchlist-name" required>
                    <Input
                      id="edit-watchlist-name"
                      name="editWatchlistName"
                      value={editName}
                      onChange={(event) => setEditName(event.target.value)}
                      autoComplete="off"
                      required
                    />
                  </FormField>
                  <FormField label="Description" htmlFor="edit-watchlist-description">
                    <Textarea
                      id="edit-watchlist-description"
                      name="editWatchlistDescription"
                      value={editDescription}
                      onChange={(event) => setEditDescription(event.target.value)}
                      autoComplete="off"
                      className="h-20"
                    />
                  </FormField>
                  <Button type="submit" variant="primary" disabled={!canUpdate}>
                    Save changes
                  </Button>
                </form>
              </details>

              {selectedWatchlist.players.length === 0 ? (
                <StatusState
                  tone="empty"
                  title="No players on this board"
                  description="Add players to start tracking priorities."
                />
              ) : (
                <div className="-mx-2 sm:-mx-3">
                  <PlayersTable
                    players={selectedWatchlist.players}
                    isLoggedIn
                    ranked
                    onReorder={reorderPlayers}
                    label={`Players on ${selectedWatchlist.name}`}
                    extraColumn={{
                      wide: true,
                      header: "Actions",
                      render: (player) => {
                        const index = selectedWatchlist.players.findIndex(
                          (p) => p._id === player._id,
                        )
                        const name = player.name
                        return (
                          <div className="flex flex-wrap items-center gap-0.5">
                            <Button
                              type="button"
                              onClick={() =>
                                reorderPlayers(player._id, selectedWatchlist.players[index - 1]._id)
                              }
                              disabled={index === 0}
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Move ${name} up`}
                            >
                              <OutlineIcons.ArrowUpIcon className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              onClick={() =>
                                reorderPlayers(player._id, selectedWatchlist.players[index + 1]._id)
                              }
                              disabled={index === selectedWatchlist.players.length - 1}
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Move ${name} down`}
                            >
                              <OutlineIcons.ArrowDownIcon className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Button
                              type="button"
                              onClick={() => handleRemovePlayer(player._id)}
                              variant="ghost"
                              size="icon-sm"
                              className="text-[#b42230] hover:bg-[#fff5f6] hover:text-[#b42230]"
                              aria-label={`Remove ${name} from ${selectedWatchlist.name}`}
                            >
                              <OutlineIcons.XMarkIcon className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            {candidateIds.has(player._id) ? (
                              <Chip tone="success" size="xs">
                                In recruitment
                              </Chip>
                            ) : (
                              <Button
                                size="xs"
                                variant="outline"
                                disabled={!candidatesQuery.isSuccess || pipeline.create.isPending}
                                aria-label={`Recruit ${name}`}
                                onClick={() => startRecruiting(player._id)}
                              >
                                Recruit
                              </Button>
                            )}
                          </div>
                        )
                      },
                    }}
                  />
                </div>
              )}
            </>
          )}
        </Panel>
      </div>

      <PlayerPicker
        open={isPickerOpen}
        onOpenChange={setIsPickerOpen}
        title={`Add to ${selectedWatchlistName}`}
        description="New players go to the end of the board."
        takenIds={takenIds}
        onAdd={(playerId) => addPlayerToWatchlist({ watchlistId: selectedWatchlistId, playerId })}
        onAdded={() => invalidateWatchlistQueries(selectedWatchlistId)}
      />

      <ConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Delete watchlist?"
        description={`This removes ${selectedWatchlistName} and its player order permanently.`}
        confirmLabel="Delete watchlist"
        cancelLabel="Cancel"
        onConfirm={handleDeleteWatchlist}
        isConfirming={deleteWatchlistMutation.isPending}
      />
    </PageContainer>
  )
}

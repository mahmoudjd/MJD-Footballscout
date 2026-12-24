"use client"

import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { useState } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { useQueryClient } from "@tanstack/react-query"
import { useUpdatePlayerMutation } from "@/features/players/hooks/useUpdatePlayerMutation"
import { usePlayerQuery } from "@/features/players/hooks/usePlayerQuery"
import ProfileHeader from "@/features/profile/components/profile-components/ProfileHeader"
import ProfileInfo from "@/features/profile/components/profile-components/ProfileInfo"
import { OutlineIcons } from "@/components/icons/outline-icons"
import { ScrollToTopButton } from "@/components/common/scroll-to-top-button"
import { useToast } from "@/lib/hooks/useToast"
import { StatusState } from "@/components/ui/status-state"
import { PageContainer } from "@/components/ui/page-container"
import { ProfilePageSkeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { LoginRequiredState } from "@/components/ui/login-required-state"
import { queryKeys } from "@/lib/react-query/query-keys"
import { ActionLink } from "@/components/ui/action-link"
import { CardSection } from "@/components/ui/detail-list"
import { PageState } from "@/components/ui/page-state"
import { AddToWatchlistMenu } from "@/features/watchlists/components/add-to-watchlist-menu"
import { MatchStats } from "@/features/players/components/player-performance"
import { AttributeBars } from "@/features/profile/components/profile-components/attributes"
import {
  scoreAttributes,
  SkillRadar,
} from "@/features/profile/components/profile-components/skill-radar"

const DeferredTabLoading = () => <LoadingSkeleton layout="list" label="Loading section" />

const Attributes = dynamic(
  () => import("@/features/profile/components/profile-components/attributes"),
  { loading: DeferredTabLoading, ssr: false },
)
const Transfers = dynamic(
  () => import("@/features/profile/components/profile-components/Transfers"),
  { loading: DeferredTabLoading, ssr: false },
)
const Titles = dynamic(() => import("@/features/profile/components/profile-components/Titles"), {
  loading: DeferredTabLoading,
  ssr: false,
})
const Awards = dynamic(() => import("@/features/profile/components/profile-components/awards"), {
  loading: DeferredTabLoading,
  ssr: false,
})
const ScoutingReports = dynamic(
  () => import("@/features/profile/components/profile-components/ScoutingReports"),
  { loading: DeferredTabLoading, ssr: false },
)
const PlayerHistory = dynamic(
  () => import("@/features/profile/components/profile-components/PlayerHistory"),
  { loading: DeferredTabLoading, ssr: false },
)
const SimilarPlayers = dynamic(
  () => import("@/features/profile/components/profile-components/SimilarPlayers"),
  { loading: DeferredTabLoading, ssr: false },
)

const dateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
})

interface PlayerProfilePageViewProps {
  playerId: string
}

type ProfileTab = "overview" | "attributes" | "career" | "similar" | "scouting" | "history"

const profileTabs: Array<[ProfileTab, string]> = [
  ["overview", "Overview"],
  ["attributes", "Attributes"],
  ["career", "Career"],
  ["similar", "Similar players"],
  ["scouting", "Scouting"],
  ["history", "History"],
]

const textLinkClassName =
  "inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-semibold text-emerald-700 hover:text-emerald-800 focus-visible:outline-3 focus-visible:outline-focus"

export function PlayerProfilePageView({ playerId }: PlayerProfilePageViewProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const toast = useToast()
  const { data: player, error, isError, isLoading } = usePlayerQuery(playerId)
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview")

  const { mutateAsync: updatePlayerMutation, isPending: isUpdating } = useUpdatePlayerMutation({
    onSuccess: async (result) => {
      if (result.updateStatus === "unavailable") {
        toast.info("No matching source data found. The saved profile is unchanged.")
        return
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.players.all })
      if (result.updateStatus === "unchanged") {
        toast.info("No changes found in the available data.")
        return
      }
      toast.success(result.name + " updated.")
    },
    onError: () => {
      toast.error("Player data could not be updated. Please try again.")
    },
  })

  const responseStatus = (error as { response?: { status?: number } } | null)?.response?.status
  const isUnauthorized = responseStatus === 401
  const isNotFound = responseStatus === 404
  const shouldThrowUnhandledError = isError && !isUnauthorized && !isNotFound

  const updatedAt = player?.timestamp ? new Date(player.timestamp) : null
  const hasValidUpdatedAt = updatedAt !== null && !Number.isNaN(updatedAt.getTime())
  const lastUpdated = hasValidUpdatedAt ? dateTimeFormatter.format(updatedAt) : "-"

  const hasCareerData =
    (player?.transfers?.length || 0) > 0 ||
    (player?.titles?.length || 0) > 0 ||
    (player?.awards?.length || 0) > 0

  if (shouldThrowUnhandledError && error) {
    throw error
  }

  const handleUpdatePlayer = async () => {
    await updatePlayerMutation({ playerId })
  }

  if (isLoading) {
    return (
      <PageContainer className="space-y-6" size="wide">
        <ProfilePageSkeleton />
      </PageContainer>
    )
  }

  if (isUnauthorized) {
    return (
      <PageContainer size="wide">
        <LoginRequiredState
          callbackUrl={`/players/${playerId}`}
          description="Player profiles are available for signed-in users."
        />
      </PageContainer>
    )
  }

  if (!player || isNotFound) {
    return (
      <PageContainer size="wide">
        <PageState
          icon={OutlineIcons.UserMinusIcon}
          title="Player not found"
          description="Look for a different name in the database."
          action={
            <ActionLink href="/players" size="md" fullWidth={false}>
              Browse players
              <OutlineIcons.ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </ActionLink>
          }
        />
      </PageContainer>
    )
  }

  const matchIndicators = !!player.performance?.matchIndicators
  const scoredAttributes = scoreAttributes(player.playerAttributes)

  return (
    <PageContainer className="space-y-[26px]" size="wide">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <button type="button" onClick={() => router.back()} className={textLinkClassName}>
          <OutlineIcons.ArrowLeftIcon className="h-4 w-4" aria-hidden="true" />
          Back
        </button>
        <p className="text-xs text-stone-500">
          Last updated{" "}
          <time
            className="font-semibold text-emerald-950 tabular-nums"
            dateTime={hasValidUpdatedAt ? updatedAt.toISOString() : undefined}
          >
            {lastUpdated}
          </time>
        </p>
      </div>

      <ProfileHeader
        player={player}
        actions={
          <>
            <Button onClick={handleUpdatePlayer} disabled={isUpdating} variant="outline">
              {!isUpdating && <OutlineIcons.ArrowPathIcon className="h-4 w-4" aria-hidden="true" />}
              {isUpdating ? "Updating…" : "Update data"}
            </Button>
            <AddToWatchlistMenu playerId={playerId} />
            <ActionLink
              href={`/compare?ids=${encodeURIComponent(playerId)}`}
              size="md"
              fullWidth={false}
            >
              <OutlineIcons.ArrowsRightLeftIcon className="h-4 w-4" aria-hidden="true" />
              Compare
            </ActionLink>
          </>
        }
      />

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ProfileTab)}>
        <TabsList aria-label="Sections">
          {profileTabs.map(([value, label]) => (
            <TabsTrigger key={value} value={value}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="mt-[26px]">
          <div className="grid gap-[26px] lg:grid-cols-[minmax(0,1.9fr)_minmax(312px,1fr)]">
            <CardSection title="Player details">
              <ProfileInfo player={player} />
            </CardSection>
            <CardSection
              title={matchIndicators ? "Match indicators" : "Skill profile"}
              action={
                scoredAttributes.length ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab("attributes")}
                    className={textLinkClassName}
                  >
                    Details
                    <OutlineIcons.ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null
              }
            >
              {scoredAttributes.length >= 3 ? (
                <SkillRadar attributes={scoredAttributes} />
              ) : scoredAttributes.length ? (
                <AttributeBars attributes={player.playerAttributes} />
              ) : (
                <p className="text-sm text-stone-500">No attributes available for this player.</p>
              )}
              {(player.performance || player.playerElo) && (
                <div className="mt-4 border-t border-stone-200 pt-4">
                  <MatchStats player={player} />
                </div>
              )}
            </CardSection>
          </div>
        </TabsContent>

        <TabsContent value="attributes" className="mt-[26px]">
          {activeTab === "attributes" ? (
            player.playerAttributes?.length > 0 ? (
              <Attributes attributes={player.playerAttributes} matchIndicators={matchIndicators} />
            ) : (
              <StatusState tone="empty" title="No attributes available" />
            )
          ) : null}
        </TabsContent>

        <TabsContent value="career" className="mt-[26px]">
          {activeTab === "career" ? (
            hasCareerData ? (
              <div className="grid gap-[26px] lg:grid-cols-[minmax(0,1.9fr)_minmax(312px,1fr)]">
                {player.transfers?.length > 0 ? (
                  <Transfers
                    transfers={player.transfers}
                    title={player.legend ? "Clubs" : undefined}
                  />
                ) : null}
                <div className="space-y-[26px]">
                  {player.transfermarktId && (
                    <p className="text-sm text-stone-600">
                      {player.legend
                        ? "Clubs and awards from Wikidata."
                        : "Transfermarkt match and transfer records and selected Wikidata awards."}{" "}
                      Career records may be incomplete.
                    </p>
                  )}
                  {player.titles?.length > 0 ? <Titles titles={player.titles} /> : null}
                  {player.awards?.length > 0 ? <Awards awards={player.awards} /> : null}
                </div>
              </div>
            ) : (
              <StatusState tone="empty" title="No career data available" />
            )
          ) : null}
        </TabsContent>

        <TabsContent value="scouting" className="mt-[26px]">
          {activeTab === "scouting" ? <ScoutingReports playerId={playerId} /> : null}
        </TabsContent>

        <TabsContent value="similar" className="mt-[26px]">
          {activeTab === "similar" ? <SimilarPlayers playerId={playerId} /> : null}
        </TabsContent>

        <TabsContent value="history" className="mt-[26px]">
          {activeTab === "history" ? <PlayerHistory playerId={playerId} /> : null}
        </TabsContent>
      </Tabs>

      <ScrollToTopButton />
    </PageContainer>
  )
}

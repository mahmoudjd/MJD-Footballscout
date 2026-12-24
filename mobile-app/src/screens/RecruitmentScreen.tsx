import React, { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import PlayerPicker from "@/src/components/PlayerPicker";
import AppSelect from "@/src/components/ui/AppSelect";
import AppButton from "@/src/components/ui/AppButton";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import CardSurface from "@/src/components/ui/CardSurface";
import LoadError from "@/src/components/ui/LoadError";
import LoadingState from "@/src/components/ui/LoadingState";
import Badge, { type BadgeTone } from "@/src/components/ui/Badge";
import IconButton from "@/src/components/ui/IconButton";
import ScreenHeader from "@/src/components/nav/ScreenHeader";
import Portrait from "@/src/components/ui/Portrait";
import StatBand from "@/src/components/ui/StatBand";
import UnderlineTabs from "@/src/components/ui/UnderlineTabs";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import { spacing, typography } from "@/src/constants/Theme";
import { useAuth } from "@/src/context/AuthContext";
import {
  RecruitmentCandidate,
  RecruitmentCandidateInput,
  RecruitmentPriority,
  RecruitmentStage,
} from "@/src/data/Types";
import { queryKeys } from "@/src/queries/queryKeys";
import { useCandidateMutations, useCandidates } from "@/src/queries/recruitment";
import { useRefreshOnFocus } from "@/src/queries/useRefreshOnFocus";
import { useWatchlists } from "@/src/queries/watchlists";
import { showError } from "@/src/utils/showError";
import { getPlayerDisplayName, positionCode } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";

const stages: Array<{ value: RecruitmentStage; label: string }> = [
  { value: "discovered", label: "Discovered" },
  { value: "video_review", label: "Video review" },
  { value: "live_scouting", label: "Live scouting" },
  { value: "shortlist", label: "Shortlist" },
  { value: "approval", label: "Approval" },
  { value: "negotiation", label: "Negotiation" },
  { value: "rejected", label: "Rejected" },
];
const priorities: RecruitmentPriority[] = ["low", "medium", "high", "critical"];

const PRIORITY_TONE: Record<RecruitmentPriority, BadgeTone> = {
  low: "muted",
  medium: "muted",
  high: "amber",
  critical: "danger",
};
const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** The next step in the pipeline; "rejected" is not one. */
function nextStage(stage: RecruitmentStage) {
  const next = stages[stages.findIndex((item) => item.value === stage) + 1];
  return next?.value === "rejected" ? undefined : next;
}

function payload(candidate: RecruitmentCandidate, changes: Partial<RecruitmentCandidateInput>) {
  return {
    playerId: candidate.playerId,
    stage: candidate.stage,
    priority: candidate.priority,
    assignee: candidate.assignee,
    deadline: candidate.deadline,
    notes: candidate.notes,
    ...changes,
  };
}

export default function RecruitmentScreen() {
  const { isAuthenticated, isAuthReady } = useAuth();
  const colors = useColors();
  const candidatesQuery = useCandidates();
  // Watchlists only pre-filter the picker; the pipeline works without them.
  const { data: watchlists } = useWatchlists();
  const mutations = useCandidateMutations();
  const [chosenStage, setChosenStage] = useState<RecruitmentStage | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  useRefreshOnFocus(queryKeys.candidates);

  const candidates = useMemo(() => candidatesQuery.data ?? [], [candidatesQuery.data]);
  const watchlistIds = useMemo(
    () => new Set(watchlists?.flatMap((item) => item.playerIds ?? [])),
    [watchlists],
  );
  const candidateIds = useMemo(() => new Set(candidates.map((item) => item.playerId)), [candidates]);
  const metrics = useMemo(() => ({
    active: candidates.filter((item) => item.stage !== "rejected").length,
    ready: candidates.filter((item) => ["shortlist", "approval", "negotiation"].includes(item.stage)).length,
    critical: candidates.filter((item) => item.priority === "critical" && item.stage !== "rejected").length,
  }), [candidates]);
  const candidatesByStage = useMemo(() => {
    const grouped = new Map<RecruitmentStage, RecruitmentCandidate[]>();
    for (const stage of stages) grouped.set(stage.value, []);
    for (const candidate of candidates) grouped.get(candidate.stage)?.push(candidate);
    return grouped;
  }, [candidates]);

  // Opens the first stage with candidates until one is chosen.
  const stage =
    chosenStage ?? stages.find(({ value }) => candidatesByStage.get(value)?.length)?.value ?? "discovered";
  const shown = candidatesByStage.get(stage) ?? [];

  const add = (playerId: string, priority: RecruitmentPriority) =>
    mutations.create.mutateAsync({
      playerId, priority, stage: "discovered", assignee: "", deadline: null, notes: "",
    });

  const update = (candidate: RecruitmentCandidate, changes: Partial<RecruitmentCandidateInput>) => {
    // Stay here, also when the last candidate leaves this stage.
    setChosenStage(stage);
    mutations.update.mutate(
      { id: candidate._id, input: payload(candidate, changes) },
      { onError: (error) => showError("Could not update", error) },
    );
  };

  const remove = (candidate: RecruitmentCandidate) => Alert.alert(
    "Remove candidate?",
    `${getPlayerDisplayName(candidate.player || undefined)} will leave the pipeline.`,
    [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () =>
          mutations.remove.mutate(candidate._id, {
            onError: (error) => showError("Could not remove", error),
          }),
      },
    ],
  );

  if (!isAuthReady || candidatesQuery.isLoading) return <LoadingState withTopInset layout="summary" label="Loading recruitment" />;
  if (!isAuthenticated) return <AuthRequiredState withTopInset callbackUrl="/account/recruitment" message="Sign in to manage your recruitment pipeline." />;

  return (
    <ScreenContainer edgeToEdge>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Recruitment">
          <IconButton icon="add" accessibilityLabel="Add players" onPress={() => setIsPickerOpen(true)} />
        </ScreenHeader>
        {candidatesQuery.isLoadingError ? (
          <LoadError message="Recruitment data could not be loaded." onRetry={candidatesQuery.refetch} />
        ) : (
          <>
            <StatBand
              stats={[
                { label: "Active", value: metrics.active },
                { label: "Ready", value: metrics.ready },
                { label: "Critical", value: metrics.critical },
              ]}
            />
            <UnderlineTabs
              tabs={stages.map(({ value, label }) => {
                const count = candidatesByStage.get(value)?.length;
                return { key: value, label: count ? `${label} · ${count}` : label };
              })}
              value={stage}
              onChange={setChosenStage}
            />
            {shown.length ? null : (
              <Text style={{ color: colors.notification }}>No players in this stage yet.</Text>
            )}
            {candidates.length ? null : <AppButton label="Add players" icon="add" onPress={() => setIsPickerOpen(true)} />}
            {shown.map((candidate) => {
              const name = getPlayerDisplayName(candidate.player || undefined);
              const next = nextStage(candidate.stage);
              return (
                <CardSurface key={candidate._id} style={styles.card}>
                  <View style={styles.row}>
                    <Portrait image={candidate.player?.image} name={name} />
                    <View style={styles.grow}>
                      <Text style={[typography.rowTitle, { color: colors.text }]}>{name}</Text>
                      <Text style={[typography.small, { color: colors.notification }]}>
                        {candidate.player?.currentClub || candidate.player?.country || "No club"} ·{" "}
                        {candidate.player?.position ? positionCode(candidate.player.position) : "Unknown position"}
                      </Text>
                    </View>
                    <Badge tone={PRIORITY_TONE[candidate.priority]}>{capitalize(candidate.priority)}</Badge>
                    <IconButton
                      icon="trash-outline"
                      tone="danger"
                      accessibilityLabel={`Remove candidate ${name}`}
                      onPress={() => remove(candidate)}
                    />
                  </View>
                  <View style={styles.row}>
                    <AppSelect
                      compact
                      placeholder="Stage"
                      options={stages}
                      value={candidate.stage}
                      onChange={(value) => update(candidate, { stage: value as RecruitmentStage })}
                    />
                    <AppSelect
                      compact
                      placeholder="Priority"
                      options={priorities.map((value) => ({ value, label: capitalize(value) }))}
                      value={candidate.priority}
                      onChange={(value) => update(candidate, { priority: value as RecruitmentPriority })}
                    />
                  </View>
                  {next ? (
                    <AppButton
                      label="Move to next stage"
                      accessibilityHint={`Moves ${name} to ${next.label}`}
                      icon="arrow-forward"
                      iconPosition="right"
                      variant="ghost"
                      disabled={mutations.update.isPending}
                      onPress={() => update(candidate, { stage: next.value })}
                    />
                  ) : null}
                </CardSurface>
              );
            })}
          </>
        )}
      </ScrollView>
      <PlayerPicker
        visible={isPickerOpen}
        title="Add to recruitment"
        withPriority
        takenIds={candidateIds}
        watchlistIds={watchlistIds}
        onAdd={add}
        onClose={() => setIsPickerOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  card: { gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  grow: { flex: 1, minWidth: 0, gap: 2 },
});

import React, { useMemo, useRef, useState } from "react";
import { router } from "expo-router";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { PlayerSummary } from "@/src/components/PlayerItem";
import PlayerPicker from "@/src/components/PlayerPicker";
import AppButton from "@/src/components/ui/AppButton";
import FormationBoard from "@/src/components/shadow/FormationBoard";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import CardSurface from "@/src/components/ui/CardSurface";
import LoadError from "@/src/components/ui/LoadError";
import LoadingState, { LoadingSection } from "@/src/components/ui/LoadingState";
import Badge from "@/src/components/ui/Badge";
import Chip from "@/src/components/ui/Chip";
import Field from "@/src/components/ui/Field";
import IconButton from "@/src/components/ui/IconButton";
import ListRow from "@/src/components/ui/ListRow";
import ScreenHeader from "@/src/components/nav/ScreenHeader";
import Portrait from "@/src/components/ui/Portrait";
import StatBand from "@/src/components/ui/StatBand";
import UnderlineTabs from "@/src/components/ui/UnderlineTabs";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import { spacing, typography } from "@/src/constants/Theme";
import { useAuth } from "@/src/context/AuthContext";
import { ShadowTeamAssignment, ShadowTeamFormation } from "@/src/data/Types";
import { queryKeys } from "@/src/queries/queryKeys";
import { useSquad, useSquadMutations, useSquads } from "@/src/queries/squads";
import { useRefreshOnFocus } from "@/src/queries/useRefreshOnFocus";
import { showError } from "@/src/utils/showError";
import { useColors } from "@/src/utils/useColors";
import { pickerPositions } from "@/src/utils/playerPicker";
import { usePlayerHrefBuilder } from "@/src/utils/usePlayerHref";
import { formatMarketValue, getPlayerDisplayName } from "@/src/utils/playerDisplay";

const formations: ShadowTeamFormation[] = ["4-3-3", "4-2-3-1", "4-4-2", "3-5-2"];
const MAX_PER_SLOT = 5;

export default function ShadowTeamScreen() {
  const { isAuthenticated, isAuthReady } = useAuth();
  const colors = useColors();
  const buildHref = usePlayerHrefBuilder();
  const teamsQuery = useSquads();
  const teams = teamsQuery.data ?? [];
  const mutations = useSquadMutations();
  const [chosenId, setChosenId] = useState("");
  const [chosenSlotId, setChosenSlotId] = useState("");
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const editorTop = useRef(0);
  const [showForm, setShowForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newFormation, setNewFormation] = useState<ShadowTeamFormation>("4-3-3");
  useRefreshOnFocus(queryKeys.squads);

  // The first squad is open until another one is chosen, also after deleting one.
  const selectedId = (teams.find((team) => team._id === chosenId) ?? teams[0])?._id ?? "";
  const detailQuery = useSquad(selectedId);
  const detail = detailQuery.data;
  const selectedSlot = detail?.slots.find((slot) => slot.id === chosenSlotId) ?? detail?.slots[0];
  const selectedSlotId = selectedSlot?.id ?? "";
  const saving = mutations.create.isPending || mutations.assign.isPending;

  const openTeam = (teamId: string) => {
    setChosenId(teamId);
    setChosenSlotId("");
  };

  const playersById = useMemo(() => new Map((detail?.players || []).map((player) => [player._id, player])), [detail?.players]);
  const selectedAssignment = detail?.assignments.find((item) => item.slotId === selectedSlotId);
  const assignedIds = useMemo(() => new Set(detail?.assignments.flatMap((item) => item.playerIds) || []), [detail?.assignments]);
  // The detail endpoint returns assigned players; alternatives contain the best unassigned candidates per role.
  const alternatives = (detail?.alternatives?.find((item) => item.slotId === selectedSlotId)?.players ?? [])
    .map((item) => item.player)
    .filter((player) => !assignedIds.has(player._id));
  const analytics = detail?.analytics;

  const saveAssignments = (assignments: ShadowTeamAssignment[]) => {
    if (!detail || saving) return;
    mutations.assign.mutate(
      { squad: detail, assignments },
      { onError: (error) => showError("Could not save", error) },
    );
  };

  const selectSlot = (slotId: string) => {
    setChosenSlotId(slotId);
    if (detail?.assignments.some((item) => item.slotId === slotId && item.playerIds.length)) {
      // The players are below the pitch; part of it stays visible under the header.
      scrollRef.current?.scrollTo({ y: Math.max(0, editorTop.current - 180), animated: true });
    } else if (!saving) setIsPickerOpen(true);
  };

  /** The first player of a position starts, further ones are alternatives. */
  const addPlayer = (playerId: string) => {
    if (!detail) return;
    const rest = detail.assignments.filter((item) => item.slotId !== selectedSlotId);
    return mutations.assign.mutateAsync({
      squad: detail,
      assignments: [...rest, { slotId: selectedSlotId, playerIds: [...(selectedAssignment?.playerIds ?? []), playerId] }],
    });
  };

  const setPrimary = (playerId: string) => {
    if (!detail || !selectedSlotId) return;
    const rest = detail.assignments.filter((item) => item.slotId !== selectedSlotId);
    const current = selectedAssignment?.playerIds.filter((id) => id !== playerId) || [];
    saveAssignments([...rest, { slotId: selectedSlotId, playerIds: [playerId, ...current].slice(0, MAX_PER_SLOT) }]);
  };
  const removeAlternative = (playerId: string) =>
    detail &&
    saveAssignments(
      detail.assignments.map((item) =>
        item.slotId === selectedSlotId
          ? { ...item, playerIds: item.playerIds.filter((id) => id !== playerId) }
          : item,
      ),
    );
  const clearSlot = () => detail && saveAssignments(detail.assignments.filter((item) => item.slotId !== selectedSlotId));

  const create = () => {
    if (!newName.trim() || saving) return;
    mutations.create.mutate(
      { name: newName.trim(), formation: newFormation },
      {
        onSuccess: (team) => {
          setNewName("");
          setShowForm(false);
          openTeam(team._id);
        },
        onError: (error) => showError("Could not create", error),
      },
    );
  };

  const removeTeam = () => detail && Alert.alert("Delete squad?", `“${detail.name}” will be permanently deleted.`, [
    { text: "Cancel", style: "cancel" },
    {
      text: "Delete",
      style: "destructive",
      onPress: () =>
        mutations.remove.mutate(detail._id, {
          onError: (error) => showError("Could not delete", error),
        }),
    },
  ]);

  if (!isAuthReady || teamsQuery.isLoading) return <LoadingState withTopInset layout="form" rows={2} label="Loading squads" />;
  if (!isAuthenticated) return <AuthRequiredState withTopInset callbackUrl="/shadow-team" message="Sign in to build and save your squads." />;

  return (
    <ScreenContainer edgeToEdge>
      <ScrollView
        ref={scrollRef}
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Squad builder">
          {teams.length ? (
            <IconButton
              icon={showForm ? "close" : "add"}
              accessibilityLabel={showForm ? "Close new squad" : "New squad"}
              onPress={() => setShowForm(!showForm)}
            />
          ) : null}
        </ScreenHeader>

        {showForm || (teamsQuery.isSuccess && !teams.length) ? (
          <CardSurface style={styles.form}>
            <Text style={[typography.h2, { color: colors.text }]}>New squad</Text>
            <Field value={newName} onChangeText={setNewName} placeholder="Squad name" />
            <View style={styles.chips}>
              {formations.map((item) => (
                <Chip key={item} label={item} active={item === newFormation} onPress={() => setNewFormation(item)} />
              ))}
            </View>
            <AppButton label="Create squad" loading={saving} disabled={!newName.trim() || saving} onPress={create} />
          </CardSurface>
        ) : null}

        {teams.length > 1 ? (
          <UnderlineTabs
            tabs={teams.map((team) => ({ key: team._id, label: team.name }))}
            value={selectedId}
            onChange={openTeam}
          />
        ) : null}

        {detail ? (
          <>
            <View style={styles.row}>
              <View style={styles.grow}>
                <Text accessibilityRole="header" style={[typography.h2, { color: colors.text }]}>{detail.name}</Text>
                <Text style={[typography.small, { color: colors.notification }]}>{detail.formation}</Text>
              </View>
              <IconButton icon="trash-outline" tone="danger" accessibilityLabel={`Delete ${detail.name}`} onPress={removeTeam} />
            </View>
            <FormationBoard
              slots={detail.slots}
              assignments={detail.assignments}
              playersById={playersById}
              selectedSlotId={selectedSlotId}
              onSelectSlot={selectSlot}
            />
            {analytics ? (
              <View style={styles.analytics}>
                <StatBand
                  stats={[
                    { label: "Coverage", value: `${analytics.filledSlots}/${analytics.totalSlots}` },
                    { label: "Avg. age", value: analytics.averageAge?.toFixed(1) ?? "–" },
                    { label: "Avg. ELO", value: analytics.averageElo?.toFixed(1) ?? "–" },
                    { label: "Value", value: formatMarketValue(String(Math.round(analytics.totalMarketValue || 0)), "€") },
                  ]}
                />
                <Text style={[typography.small, { color: colors.notification }]}>
                  {analytics.missingPositions.length
                    ? `Open: ${analytics.missingPositions.map((item) => item.shortLabel).join(", ")}`
                    : "Every position has a primary player."}
                  {analytics.duplicatePlayers.length
                    ? ` · ${analytics.duplicatePlayers.length} player${analytics.duplicatePlayers.length === 1 ? "" : "s"} in several positions`
                    : ""}
                </Text>
              </View>
            ) : null}
            {selectedSlot ? (
              <View onLayout={({ nativeEvent }) => { editorTop.current = nativeEvent.layout.y; }}>
                <CardSurface>
                  <View style={styles.row}>
                    <Text accessibilityRole="header" style={[typography.h2, styles.grow, { color: colors.text }]}>
                      {selectedSlot.label}
                    </Text>
                    {selectedAssignment?.playerIds.length ? (
                      <AppButton label="Clear" size="sm" variant="danger" fullWidth={false} disabled={saving} onPress={clearSlot} />
                    ) : null}
                  </View>
                  {selectedAssignment?.playerIds.length ? null : (
                    <Text style={[styles.hint, { color: colors.notification }]}>No player in this position yet.</Text>
                  )}
                  {selectedAssignment?.playerIds.map((id, index, ids) => {
                    const player = playersById.get(id);
                    return (
                      <ListRow
                        key={id}
                        last={index === ids.length - 1}
                        accessibilityHint="Opens the player profile"
                        onPress={index === 0 && player ? () => router.push(buildHref(id)) : undefined}
                      >
                        <Portrait image={player?.image} name={getPlayerDisplayName(player)} />
                        <Text numberOfLines={1} style={[typography.rowTitle, styles.grow, { color: colors.text }]}>
                          {index === 0 ? "★ " : ""}
                          {getPlayerDisplayName(player)}
                        </Text>
                        {index > 0 ? (
                          <>
                            <AppButton
                              label="Start"
                              size="sm"
                              variant="ghost"
                              fullWidth={false}
                              disabled={saving}
                              onPress={() => setPrimary(id)}
                            />
                            <IconButton
                              icon="close"
                              accessibilityLabel={`Remove ${getPlayerDisplayName(player)}`}
                              disabled={saving}
                              onPress={() => removeAlternative(id)}
                            />
                          </>
                        ) : (
                          <Badge>{player?.elo ? Math.round(player.elo) : "–"}</Badge>
                        )}
                      </ListRow>
                    );
                  })}
                  {(selectedAssignment?.playerIds.length ?? 0) < MAX_PER_SLOT ? (
                    <AppButton
                      label={selectedAssignment?.playerIds.length ? "Add alternative" : "Add player"}
                      icon="add"
                      size="md"
                      style={styles.hint}
                      disabled={saving}
                      onPress={() => setIsPickerOpen(true)}
                    />
                  ) : null}
                  {alternatives.length ? (
                    <>
                      <Text style={[typography.small, styles.hint, { color: colors.notification }]}>
                        Suggestions · tap to make primary
                      </Text>
                      {alternatives.map((player, index) => (
                        <ListRow
                          key={player._id}
                          last={index === alternatives.length - 1}
                          accessibilityLabel={`Make ${getPlayerDisplayName(player)} the primary player`}
                          disabled={saving}
                          onPress={() => setPrimary(player._id)}
                        >
                          <PlayerSummary player={player} />
                          <Badge>{player.elo ? Math.round(player.elo) : "–"}</Badge>
                        </ListRow>
                      ))}
                    </>
                  ) : null}
                </CardSurface>
              </View>
            ) : null}
          </>
        ) : teamsQuery.isLoadingError ? (
          <LoadError message="Squads could not be loaded." onRetry={teamsQuery.refetch} />
        ) : detailQuery.isLoadingError ? (
          <LoadError message="This squad could not be loaded." onRetry={detailQuery.refetch} />
        ) : teams.length === 0 ? (
          <Text style={{ color: colors.notification }}>No squads yet. Create your first one above.</Text>
        ) : (
          <LoadingSection layout="squad" label="Loading formation" />
        )}
      </ScrollView>
      <PlayerPicker
        visible={isPickerOpen}
        title={selectedSlot ? `Add ${selectedSlot.label}` : "Add player"}
        single
        initialPosition={pickerPositions.find((item) => item === selectedSlot?.positionGroup)}
        takenIds={assignedIds}
        onAdd={addPlayer}
        onClose={() => setIsPickerOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 22, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  form: { gap: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  grow: { flex: 1, minWidth: 0 },
  analytics: { gap: spacing.sm },
  hint: { marginTop: spacing.md },
});

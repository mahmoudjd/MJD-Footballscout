import React, { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AppSelect from "@/src/components/ui/AppSelect";
import AppButton from "@/src/components/ui/AppButton";
import FormationBoard from "@/src/components/shadow/FormationBoard";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import CardSurface from "@/src/components/ui/CardSurface";
import LoadError from "@/src/components/ui/LoadError";
import LoadingState, { LoadingSection } from "@/src/components/ui/LoadingState";
import PageHeaderCard from "@/src/components/ui/PageHeaderCard";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import Colors from "@/src/constants/Colors";
import { numeric } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import { useAuth } from "@/src/context/AuthContext";
import { ShadowTeamAssignment, ShadowTeamFormation } from "@/src/data/Types";
import { queryKeys } from "@/src/queries/queryKeys";
import { useSquad, useSquadMutations, useSquads } from "@/src/queries/squads";
import { useRefreshOnFocus } from "@/src/queries/useRefreshOnFocus";
import { showError } from "@/src/utils/showError";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";

const formations: ShadowTeamFormation[] = ["4-3-3", "4-2-3-1", "4-4-2", "3-5-2"];

function formatMoney(value: number) {
  if (!value || value <= 0) return "—";
  if (value >= 1_000_000_000) return `€${(value / 1_000_000_000).toFixed(1)}B`;
  if (value >= 1_000_000) return `€${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `€${(value / 1_000).toFixed(1)}K`;
  return `€${Math.round(value)}`;
}

export default function ShadowTeamScreen() {
  const { isDark } = React.useContext(AppContext);
  const { isAuthenticated, isAuthReady } = useAuth();
  const colors = Colors[isDark ? "dark" : "light"];
  const teamsQuery = useSquads();
  const teams = teamsQuery.data ?? [];
  const mutations = useSquadMutations();
  const [chosenId, setChosenId] = useState("");
  const [chosenSlotId, setChosenSlotId] = useState("");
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
  const roleOptions = useMemo(() => {
    const candidates = detail?.alternatives?.find((item) => item.slotId === selectedSlotId)?.players.map((item) => item.player) || [];
    return candidates.filter((player) => !assignedIds.has(player._id)).map((player) => ({ value: player._id, label: `${getPlayerDisplayName(player)} · ELO ${player.elo || "–"}` }));
  }, [detail, selectedSlotId, assignedIds]);
  const analytics = detail?.analytics;

  const saveAssignments = (assignments: ShadowTeamAssignment[]) => {
    if (!detail || saving) return;
    mutations.assign.mutate(
      { squad: detail, assignments },
      { onError: (error) => showError("Could not save", error) },
    );
  };

  const setPrimary = (playerId: string) => {
    if (!detail || !selectedSlotId) return;
    const rest = detail.assignments.filter((item) => item.slotId !== selectedSlotId);
    const current = selectedAssignment?.playerIds.filter((id) => id !== playerId) || [];
    saveAssignments([...rest, { slotId: selectedSlotId, playerIds: [playerId, ...current].slice(0, 5) }]);
  };
  const clearSlot = () => detail && saveAssignments(detail.assignments.filter((item) => item.slotId !== selectedSlotId));

  const create = () => {
    if (!newName.trim() || saving) return;
    mutations.create.mutate(
      { name: newName.trim(), formation: newFormation },
      {
        onSuccess: (team) => {
          setNewName("");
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

  return <ScreenContainer edgeToEdge style={styles.screen}><ScrollView contentInsetAdjustmentBehavior="automatic" style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <PageHeaderCard icon="football-outline" title="Squad Builder" subtitle="Build future squads, identify gaps and compare alternatives." />
    <>
      <CardSurface>
        <Text style={[styles.title, { color: colors.text }]}>Create team</Text>
        <TextInput value={newName} onChangeText={setNewName} placeholder="Summer recruitment 2027" placeholderTextColor={colors.notification} style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]} />
        <AppSelect placeholder="Formation" options={formations.map((item) => ({ value: item, label: item }))} value={newFormation} onChange={(value) => setNewFormation(value as ShadowTeamFormation)} style={styles.formationSelect} />
        <AppButton label="Create team" icon="add" size="md" loading={saving} disabled={!newName.trim() || saving} onPress={create} style={styles.createBtn} />
      </CardSurface>
      {teams.length ? <AppSelect placeholder="Choose team" options={teams.map((team) => ({ value: team._id, label: `${team.name} · ${team.formation}` }))} value={selectedId} onChange={openTeam} /> : null}
      {detail ? <>
        <CardSurface><View style={styles.headingRow}><View style={styles.grow}><Text style={[styles.teamName, { color: colors.text }]}>{detail.name}</Text><Text style={[styles.muted, { color: colors.notification }]}>{detail.formation} · {detail.assignments.filter((item) => item.playerIds.length).length}/11 positions filled</Text></View><Pressable onPress={removeTeam} hitSlop={10}><Ionicons name="trash-outline" size={20} color="#dc2626" /></Pressable></View></CardSurface>
        <FormationBoard
          slots={detail.slots}
          assignments={detail.assignments}
          playersById={playersById}
          selectedSlotId={selectedSlotId}
          onSelectSlot={setChosenSlotId}
        />
        {analytics ? <CardSurface>
          <Text style={[styles.title, { color: colors.text }]}>Squad dashboard</Text>
          <Text style={[styles.muted, { color: colors.notification }]}>Based on the primary player in each position.</Text>
          <View style={styles.metricGrid}>
            {[
              { label: "Coverage", value: `${analytics.filledSlots}/${analytics.totalSlots}`, icon: "grid" as const, fg: "#10b981", soft: "rgba(16,185,129,0.14)" },
              { label: "Avg age", value: analytics.averageAge?.toFixed(1) ?? "—", icon: "hourglass" as const, fg: "#8b5cf6", soft: "rgba(139,92,246,0.14)" },
              { label: "Avg ELO", value: analytics.averageElo?.toFixed(1) ?? "—", icon: "stats-chart" as const, fg: "#f43f5e", soft: "rgba(244,63,94,0.14)" },
              { label: "Total value", value: formatMoney(analytics.totalMarketValue), icon: "cash" as const, fg: "#f59e0b", soft: "rgba(245,158,11,0.16)" },
            ].map((metric) => (
              <View key={metric.label} style={[styles.metricCell, { backgroundColor: colors.background, borderColor: colors.border }]}>
                <View style={styles.metricTop}>
                  <View style={[styles.metricIcon, { backgroundColor: metric.soft }]}>
                    <Ionicons name={metric.icon} size={13} color={metric.fg} />
                  </View>
                  <Text style={[styles.metricLabel, { color: colors.notification }]} numberOfLines={1}>{metric.label}</Text>
                </View>
                <Text style={[styles.metricValue, numeric, { color: colors.text }]} numberOfLines={1}>{metric.value}</Text>
              </View>
            ))}
          </View>
          <View style={styles.insightRow}>
            <Ionicons name={analytics.missingPositions.length ? "alert-circle" : "checkmark-circle"} size={16} color={analytics.missingPositions.length ? "#f59e0b" : "#16a34a"} />
            <Text style={[styles.insightText, { color: colors.text }]}>
              {analytics.missingPositions.length ? `${analytics.missingPositions.length} open: ${analytics.missingPositions.map((item) => item.shortLabel).join(", ")}` : "Every position has a primary player"}
            </Text>
          </View>
          {analytics.duplicatePlayers.length ? <View style={styles.insightRow}>
            <Ionicons name="copy-outline" size={16} color="#f59e0b" />
            <Text style={[styles.insightText, { color: colors.text }]}>{analytics.duplicatePlayers.length} player{analytics.duplicatePlayers.length === 1 ? "" : "s"} placed in multiple positions</Text>
          </View> : null}
        </CardSurface> : null}
        {selectedSlot ? <CardSurface><Text style={[styles.title, { color: colors.text }]}>{selectedSlot.label}</Text><Text style={[styles.muted, { color: colors.notification }]}>Select a recommended {selectedSlot.positionGroup.toLowerCase()} as primary player.</Text>{selectedAssignment?.playerIds.map((id, index) => <View key={id} style={[styles.assignedRow, { borderColor: colors.border }]}><Text style={[styles.grow, { color: colors.text, fontWeight: "700" }]}>{index === 0 ? "★ " : ""}{getPlayerDisplayName(playersById.get(id)) || id}</Text>{index > 0 ? <Pressable onPress={() => setPrimary(id)}><Text style={{ color: colors.tint, fontWeight: "800" }}>Make primary</Text></Pressable> : null}</View>)}<AppSelect placeholder="Add recommended player" options={roleOptions} value="" onChange={setPrimary} style={styles.recommendSelect} />{selectedAssignment ? <Pressable onPress={clearSlot} style={styles.clearButton}><Text style={styles.clearText}>Clear position</Text></Pressable> : null}</CardSurface> : null}
      </> : teamsQuery.isLoadingError ? <CardSurface><LoadError message="Squads could not be loaded." onRetry={teamsQuery.refetch} /></CardSurface> : detailQuery.isLoadingError ? <CardSurface><LoadError message="This squad could not be loaded." onRetry={detailQuery.refetch} /></CardSurface> : teams.length === 0 ? <CardSurface><Text style={[styles.title, { color: colors.text }]}>No squads yet</Text><Text style={[styles.muted, { color: colors.notification }]}>Create your first formation above.</Text></CardSurface> : <LoadingSection layout="squad" label="Loading formation" />}
    </>
  </ScrollView></ScreenContainer>;
}

const styles = StyleSheet.create({
  screen: {}, scroll: { flex: 1, width: "100%" }, content: { gap: 12, paddingHorizontal: 16, paddingBottom: 24 }, title: { fontSize: 17, fontWeight: "800" }, muted: { fontSize: 12, lineHeight: 18, marginTop: 3 },
  input: { minHeight: 44, borderWidth: 1, borderRadius: 12, marginTop: 12, paddingHorizontal: 12, fontSize: 14 }, formationSelect: { marginTop: 10 }, createBtn: { marginTop: 10 }, headingRow: { flexDirection: "row", alignItems: "center", gap: 10 }, grow: { flex: 1 }, teamName: { fontSize: 21, fontWeight: "900" },
  assignedRow: { minHeight: 44, borderBottomWidth: 1, flexDirection: "row", alignItems: "center", gap: 8 }, recommendSelect: { marginTop: 12 }, clearButton: { marginTop: 9, padding: 10, alignItems: "center" }, clearText: { color: "#dc2626", fontWeight: "800" },
  metricGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  metricCell: { width: "47.8%", flexGrow: 1, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 11 },
  metricTop: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 8 },
  metricIcon: { width: 24, height: 24, borderRadius: 7, alignItems: "center", justifyContent: "center" },
  metricValue: { fontSize: 21, fontWeight: "900", letterSpacing: -0.4 },
  metricLabel: { flex: 1, fontSize: 10, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.6 },
  insightRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  insightText: { flex: 1, fontSize: 12.5, fontWeight: "600", lineHeight: 17 },
});

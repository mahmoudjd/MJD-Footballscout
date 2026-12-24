import React, { useLayoutEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { router, useNavigation } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Attributes from "@/src/components/profileComponents/Attributes";
import HeaderProfile from "@/src/components/profileComponents/HeaderProfile";
import HistoryTab from "@/src/components/profileComponents/HistoryTab";
import ProfileInfo from "@/src/components/profileComponents/ProfileInfo";
import ScoutingTab, { type ReportDraft } from "@/src/components/profileComponents/ScoutingTab";
import SimilarTab from "@/src/components/profileComponents/SimilarTab";
import Titles from "@/src/components/profileComponents/Titles";
import Transfers from "@/src/components/profileComponents/Transfers";
import AppButton from "@/src/components/ui/AppButton";
import IconButton from "@/src/components/ui/IconButton";
import Skeleton from "@/src/components/ui/Skeleton";
import StatBand from "@/src/components/ui/StatBand";
import UnderlineTabs from "@/src/components/ui/UnderlineTabs";
import AddToWatchlist from "@/src/components/watchlists/AddToWatchlist";
import { spacing, typography } from "@/src/constants/Theme";
import { useAuth } from "@/src/context/AuthContext";
import type { Attribute, Award, PlayerType, Title, Transfer } from "@/src/data/Types";
import {
  useDeletePlayer,
  usePlayerHistory,
  usePlayerReports,
  useSimilarPlayers,
  useUpdatePlayer,
} from "@/src/queries/players";
import { formatTimestamp } from "@/src/utils/formatTimestamp";
import { formatMarketValue, getPlayerDisplayName, positionCode } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";
import { showError } from "@/src/utils/showError";
import { useTabSegment } from "@/src/utils/usePlayerHref";

/** Scroll distance after which the name in the page is covered by the bar. */
const NAME_HIDDEN_AT = 40;

type ProfileTabKey = "overview" | "attributes" | "career" | "scouting" | "history" | "similar";

const PROFILE_TABS: Array<{ key: ProfileTabKey; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "attributes", label: "Attributes" },
  { key: "career", label: "Career" },
  { key: "similar", label: "Similar" },
  { key: "scouting", label: "Scouting" },
  { key: "history", label: "History" },
];

function safeArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/** Only shown to signed-in users. */
export default function PlayerProfile({ player }: { player: PlayerType }) {
  const navigation = useNavigation();
  const palette = useColors();
  const tab = useTabSegment();
  const [isNameHidden, setIsNameHidden] = useState(false);
  const { isAdmin } = useAuth();
  const { mutate: updatePlayer, isPending: isUpdating } = useUpdatePlayer(player._id);
  const { mutate: deletePlayer } = useDeletePlayer(player._id);
  const [activeTab, setActiveTab] = useState<ProfileTabKey>("overview");
  const [reportDraft, setReportDraft] = useState<ReportDraft | null>(null);

  // Loaded with the profile, so that the other tabs open without waiting.
  usePlayerReports(player._id);
  usePlayerHistory(player._id);
  useSimilarPlayers(player._id);

  const playerAttributes = safeArray<Attribute>(player.playerAttributes);
  const transfers = safeArray<Transfer>(player.transfers);
  const titles = safeArray<Title>(player.titles);
  const awards = safeArray<Award>(player.awards);

  // The bar shows the name as soon as the large one has scrolled away.
  useLayoutEffect(() => {
    const name = getPlayerDisplayName(player);
    navigation.setOptions({ title: name, headerTitle: isNameHidden ? name.toUpperCase() : "" });
  }, [navigation, player, isNameHidden]);

  useLayoutEffect(() => {
    const confirmDelete = () =>
      Alert.alert("Confirm", "Are you sure you want to delete this player", [
        { text: "Cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            deletePlayer(undefined, {
              onSuccess: () => navigation.goBack(),
              onError: (error) => showError("Error", error),
            }),
        },
      ]);

    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerActions}>
          {isAdmin ? (
            <IconButton
              icon="trash-outline"
              tone="danger"
              accessibilityLabel="Delete player"
              disabled={isUpdating}
              onPress={confirmDelete}
            />
          ) : null}
          <IconButton
            icon="refresh"
            accessibilityLabel="Refresh player data"
            disabled={isUpdating}
            onPress={() => updatePlayer(undefined, { onError: (error) => showError("Error", error) })}
          />
        </View>
      ),
    });
  }, [navigation, isAdmin, isUpdating, updatePlayer, deletePlayer]);

  return (
    <SafeAreaView edges={["left", "right"]} style={{ flex: 1, backgroundColor: palette.background }}>
      <ScrollView
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        onScroll={({ nativeEvent }) => setIsNameHidden(nativeEvent.contentOffset.y > NAME_HIDDEN_AT)}
        scrollEventThrottle={32}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <HeaderProfile player={player} />

        {isUpdating ? (
          <View accessible accessibilityLabel="Updating player data" accessibilityRole="progressbar">
            <Skeleton height={4} />
          </View>
        ) : null}

        <StatBand
          stats={[
            { label: "Position", value: positionCode(player.position) },
            { label: "Age", value: player.age || "–" },
            { label: "ELO", value: player.elo ? Math.round(player.elo) : "–" },
            { label: "Value", value: formatMarketValue(player.value, player.currency) },
          ]}
        />

        <View style={styles.actions}>
          <AddToWatchlist playerId={player._id} />
          <View style={styles.action}>
            <AppButton
              label="Compare"
              icon="swap-horizontal-outline"
              variant="ghost"
              onPress={() =>
                router.push({ pathname: `/${tab}/compare`, params: { player: player._id } } as never)
              }
            />
          </View>
        </View>

        <UnderlineTabs tabs={PROFILE_TABS} value={activeTab} onChange={setActiveTab} />

        {activeTab === "overview" ? (
          <View>
            <ProfileInfo player={player} />
            <Text style={[typography.small, styles.updated, { color: palette.notification }]}>
              Updated {formatTimestamp(player.timestamp)}
            </Text>
          </View>
        ) : null}
        {activeTab === "attributes" ? (
          playerAttributes.length > 0 ? (
            <Attributes attributes={playerAttributes} />
          ) : (
            <Text style={{ color: palette.notification }}>No attributes available.</Text>
          )
        ) : null}
        {activeTab === "career" ? (
          transfers.length > 0 || titles.length > 0 || awards.length > 0 ? (
            <>
              {transfers.length > 0 ? <Transfers transfers={transfers} title={player.legend ? "Clubs" : undefined} /> : null}
              {titles.length > 0 ? <Titles heading="Titles" titles={titles} /> : null}
              {awards.length > 0 ? <Titles heading="Awards" titles={awards} /> : null}
            </>
          ) : (
            <Text style={{ color: palette.notification }}>No career data available.</Text>
          )
        ) : null}
        {activeTab === "similar" ? <SimilarTab playerId={player._id} /> : null}
        {activeTab === "scouting" ? (
          <ScoutingTab playerId={player._id} draft={reportDraft} setDraft={setReportDraft} />
        ) : null}
        {activeTab === "history" ? <HistoryTab playerId={player._id} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { gap: 22, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  headerActions: { flexDirection: "row", alignItems: "center" },
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1 },
  updated: { marginTop: spacing.md },
});

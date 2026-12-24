import React, { useContext, useLayoutEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Attributes from "@/src/components/profileComponents/Attributes";
import Awards from "@/src/components/profileComponents/Awards";
import HeaderProfile from "@/src/components/profileComponents/HeaderProfile";
import HistoryTab from "@/src/components/profileComponents/HistoryTab";
import ProfileInfo from "@/src/components/profileComponents/ProfileInfo";
import ProfileSection from "@/src/components/profileComponents/ProfileSection";
import ScoutingTab, { type ReportDraft } from "@/src/components/profileComponents/ScoutingTab";
import SimilarTab from "@/src/components/profileComponents/SimilarTab";
import Titles from "@/src/components/profileComponents/Titles";
import Transfers from "@/src/components/profileComponents/Transfers";
import AppBackground from "@/src/components/ui/AppBackground";
import PressableScale from "@/src/components/ui/PressableScale";
import Skeleton from "@/src/components/ui/Skeleton";
import Colors from "@/src/constants/Colors";
import { accentSoft, accentSoftText, numeric, radius, shadow } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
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
import { showError } from "@/src/utils/showError";

type ProfileTabKey = "overview" | "attributes" | "career" | "scouting" | "history" | "similar";

const PROFILE_TABS: Array<{
  key: ProfileTabKey;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}> = [
  { key: "overview", label: "Overview", icon: "grid-outline" },
  { key: "attributes", label: "Attributes", icon: "speedometer-outline" },
  { key: "career", label: "Career", icon: "trail-sign-outline" },
  { key: "similar", label: "Similar", icon: "people-outline" },
  { key: "scouting", label: "Scouting", icon: "clipboard-outline" },
  { key: "history", label: "History", icon: "pulse-outline" },
];

function safeArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/** Only shown to signed-in users. */
export default function PlayerProfile({ player }: { player: PlayerType }) {
  const navigation = useNavigation();
  const { isDark } = useContext(AppContext);
  const palette = Colors[isDark ? "dark" : "light"];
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

  const quickStats = [
    {
      icon: "hourglass-outline" as const,
      label: "Age",
      value: typeof player.age === "number" ? `${player.age}` : "-",
    },
    {
      icon: "stats-chart-outline" as const,
      label: "ELO",
      value: typeof player.elo === "number" ? `${player.elo}` : "-",
    },
    {
      icon: "cash-outline" as const,
      label: "Value",
      value: `${player.value || "-"} ${player.currency || ""}`.trim() || "-",
    },
    {
      icon: "navigate-outline" as const,
      label: "Position",
      value: player.position || "-",
    },
  ];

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
            <Pressable
              onPress={confirmDelete}
              disabled={isUpdating}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Delete player"
            >
              <Ionicons name="trash" size={22} color={palette.text} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={() =>
              updatePlayer(undefined, { onError: (error) => showError("Error", error) })
            }
            disabled={isUpdating}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Refresh player data"
          >
            <Ionicons name="refresh" size={22} color={palette.text} />
          </Pressable>
        </View>
      ),
    });
  }, [navigation, palette.text, isAdmin, isUpdating, updatePlayer, deletePlayer]);

  return (
    <SafeAreaView edges={["left", "right"]} style={{ flex: 1, backgroundColor: palette.background }}>
      <AppBackground />

      <ScrollView
        style={styles.profilePage}
        contentContainerStyle={styles.profileContent}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      >
        <HeaderProfile player={player} />

        {isUpdating ? (
          <View style={[styles.updatingBanner, { borderColor: palette.border, backgroundColor: palette.card }]}>
            <Skeleton height={6} width={40} />
            <Text style={{ color: palette.notification }}>Updating player data...</Text>
          </View>
        ) : null}

        <View style={styles.quickStatsRow}>
          {quickStats.map((stat) => (
            <View
              key={stat.label}
              style={[styles.quickStatCard, { borderColor: palette.border, backgroundColor: palette.card }]}
            >
              <View style={styles.quickStatTop}>
                <View style={[styles.quickStatIcon, { backgroundColor: accentSoft(isDark) }]}>
                  <Ionicons name={stat.icon} size={13} color={accentSoftText(isDark)} />
                </View>
                <Text style={[styles.quickStatLabel, { color: palette.notification }]} numberOfLines={1}>
                  {stat.label}
                </Text>
              </View>
              <Text style={[styles.quickStatValue, numeric, { color: palette.text }]} numberOfLines={1}>
                {stat.value}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={13} color={palette.notification} />
          <Text style={[styles.metaLabel, { color: palette.notification }]}>Last updated</Text>
          <Text style={[styles.metaValue, { color: palette.text }]} numberOfLines={1}>
            {formatTimestamp(player.timestamp)}
          </Text>
        </View>

        {/* Segmented section control — sits inline in the middle of the page. */}
        <View style={[styles.segmentBar, { backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(10,15,41,0.045)", borderColor: palette.border }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.segmentContent}
          >
            {PROFILE_TABS.map((tab) => {
              const selected = activeTab === tab.key;
              return (
                <PressableScale
                  key={tab.key}
                  scaleTo={0.94}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setActiveTab(tab.key)}
                  style={[
                    styles.segment,
                    selected ? { backgroundColor: palette.accent } : null,
                    selected ? shadow(isDark).sm : null,
                  ]}
                >
                  <Ionicons
                    name={tab.icon}
                    size={15}
                    color={selected ? palette.accentText : palette.notification}
                  />
                  <Text
                    style={[styles.segmentText, { color: selected ? palette.accentText : palette.notification }]}
                  >
                    {tab.label}
                  </Text>
                </PressableScale>
              );
            })}
          </ScrollView>
        </View>

        {activeTab === "overview" ? (
          <ProfileSection>
            <Text style={[styles.heading, { color: palette.text }]}>Complete Player Details</Text>
            <Text style={[styles.headingSubtitle, { color: palette.notification }]}>
              All available profile information is shown here at a glance.
            </Text>
            <ProfileInfo player={player} />
          </ProfileSection>
        ) : null}
        {activeTab === "attributes" ? (
          playerAttributes.length > 0 ? (
            <Attributes attributes={playerAttributes} />
          ) : (
            <ProfileSection>
              <Text style={{ color: palette.notification }}>No attributes available.</Text>
            </ProfileSection>
          )
        ) : null}
        {activeTab === "career" ? (
          transfers.length > 0 || titles.length > 0 || awards.length > 0 ? (
            <>
              {transfers.length > 0 ? <Transfers transfers={transfers} title={player.legend ? "Clubs" : undefined} /> : null}
              {titles.length > 0 ? <Titles titles={titles} /> : null}
              {awards.length > 0 ? <Awards awards={awards} /> : null}
            </>
          ) : (
            <ProfileSection>
              <Text style={{ color: palette.notification }}>No career data available.</Text>
            </ProfileSection>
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
  profilePage: {
    flex: 1,
    width: "100%",
  },
  profileContent: {
    paddingTop: 16,
    paddingBottom: 20,
    paddingHorizontal: 15,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    columnGap: 8,
  },
  updatingBanner: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  quickStatsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
    marginBottom: 12,
  },
  quickStatCard: {
    width: "48.5%",
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  quickStatTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 8,
  },
  quickStatIcon: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  quickStatValue: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  quickStatLabel: {
    flex: 1,
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
    marginBottom: 14,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: "700",
  },
  metaValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 12.5,
    fontWeight: "800",
  },
  segmentBar: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: 12,
  },
  segmentContent: {
    gap: 4,
  },
  segment: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radius.sm,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: "800",
  },
  heading: {
    fontSize: 18,
    fontWeight: "800",
  },
  headingSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 3,
    marginBottom: 14,
  },
});

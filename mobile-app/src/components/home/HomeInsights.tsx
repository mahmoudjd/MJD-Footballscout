import React, { useCallback, useEffect, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { getPlayersHighlights, getPlayersStats } from "@/src/api/players";
import HomeInsightsSkeleton from "@/src/components/home/HomeInsightsSkeleton";
import RankedList from "@/src/components/home/RankedList";
import PlayerItem from "@/src/components/PlayerItem";
import Brand from "@/src/components/ui/Brand";
import Initials from "@/src/components/ui/Initials";
import LoadError from "@/src/components/ui/LoadError";
import PageHeader from "@/src/components/ui/PageHeader";
import Portrait from "@/src/components/ui/Portrait";
import StatBand from "@/src/components/ui/StatBand";
import { Text } from "@/src/components/ui/Text";
import UnderlineTabs from "@/src/components/ui/UnderlineTabs";
import { fonts, radius, spacing, typography } from "@/src/constants/Theme";
import type { PlayerHighlightsResponse, PlayerStatsResponse } from "@/src/data/Types";
import { formatMarketValue, getPlayerDisplayName } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";
import { usePlayerHrefBuilder } from "@/src/utils/usePlayerHref";

const rankings = [
  { key: "topEloPlayers", label: "Top ELO" },
  { key: "youngTalents", label: "Young talents" },
  { key: "marketLeaders", label: "Market leaders" },
] as const;

export default function HomeInsights() {
  const colors = useColors();
  const buildHref = usePlayerHrefBuilder();
  const [stats, setStats] = useState<PlayerStatsResponse | null>(null);
  const [highlights, setHighlights] = useState<PlayerHighlightsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [ranking, setRanking] = useState<(typeof rankings)[number]["key"]>("topEloPlayers");

  const loadInsights = useCallback(async () => {
    try {
      const [statsResult, highlightsResult] = await Promise.all([getPlayersStats(), getPlayersHighlights()]);
      setStats(statsResult);
      setHighlights(highlightsResult);
    } catch (error) {
      console.error(error);
      setStats(null);
    }
  }, []);

  const loadWithSkeleton = useCallback(async () => {
    setIsLoading(true);
    await loadInsights();
    setIsLoading(false);
  }, [loadInsights]);

  useEffect(() => {
    void loadWithSkeleton();
  }, [loadWithSkeleton]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadInsights();
    setIsRefreshing(false);
  };

  const ranked = highlights?.[ranking] ?? [];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.tint} />}
      contentContainerStyle={styles.content}
    >
      <View style={styles.brandRow}>
        <Brand />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Account"
          hitSlop={6}
          onPress={() => router.push("/account")}
        >
          <Initials />
        </Pressable>
      </View>

      {isLoading ? (
        <HomeInsightsSkeleton />
      ) : !stats || !highlights ? (
        <>
          <PageHeader title="Discover" />
          <LoadError message="Insights could not be loaded." onRetry={loadWithSkeleton} />
        </>
      ) : (
        <>
          <View style={styles.section}>
            <PageHeader title="On the radar" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.bleed}
              contentContainerStyle={styles.radar}
            >
              {highlights.topEloPlayers.map((player) => (
                <Link key={player._id} href={buildHref(player._id)} asChild>
                  <Pressable accessibilityRole="button" accessibilityHint="Opens the player profile" style={styles.radarCard}>
                    <Portrait image={player.image} name={player.name} style={styles.radarFace} />
                    <Text numberOfLines={1} style={[styles.radarName, { color: colors.text }]}>
                      {getPlayerDisplayName(player)}
                    </Text>
                    <Text numberOfLines={1} style={[typography.small, { color: colors.notification }]}>
                      {player.currentClub || player.country}
                    </Text>
                    <Text style={[typography.label, { color: colors.tint }]}>ELO {player.elo}</Text>
                  </Pressable>
                </Link>
              ))}
            </ScrollView>
          </View>

          <View>
            <View style={styles.sectionHead}>
              <Text accessibilityRole="header" style={[typography.h2, { color: colors.text }]}>Player rankings</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View all players"
                hitSlop={12}
                onPress={() => router.push("/playerList")}
                style={styles.viewAll}
              >
                <Text style={[typography.label, { color: colors.tint }]}>View all</Text>
                <Ionicons name="chevron-forward" size={16} color={colors.tint} />
              </Pressable>
            </View>
            <UnderlineTabs tabs={rankings} value={ranking} onChange={setRanking} />
            {ranked.length === 0 ? (
              <Text style={[styles.empty, { color: colors.notification }]}>No players in this ranking.</Text>
            ) : null}
            {ranked.slice(0, 5).map((player, index, shown) => (
              <PlayerItem
                key={player._id}
                player={player}
                last={index === shown.length - 1}
                badge={
                  ranking === "marketLeaders"
                    ? formatMarketValue(player.value, player.currency)
                    : ranking === "youngTalents"
                      ? `${player.age} yrs`
                      : undefined
                }
              />
            ))}
          </View>

          <StatBand
            stats={[
              { label: "Total players", value: stats.totalPlayers.toLocaleString("en-GB") },
              { label: "Average age", value: stats.averageAge },
              { label: "Average ELO", value: stats.averageElo },
            ]}
          />
          <RankedList
            title="Top positions"
            emptyText="No position data available."
            items={stats.positions.slice(0, 4).map(({ position, count }) => ({ label: position, value: count }))}
          />
          <RankedList
            title="Top countries"
            emptyText="No country data available."
            items={stats.topCountries.map(({ country, count }) => ({ label: country, value: count }))}
          />
          {stats.latestUpdate ? (
            <Text style={[typography.small, { color: colors.notification }]}>
              Updated {new Date(stats.latestUpdate).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
            </Text>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl, gap: 22 },
  brandRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  section: { gap: spacing.md },
  bleed: { marginHorizontal: -spacing.lg },
  radar: { gap: 14, paddingHorizontal: spacing.lg },
  radarCard: { width: 150, gap: 2 },
  radarFace: { width: 150, borderRadius: radius.lg, marginBottom: 7 },
  radarName: { fontFamily: fonts.display, fontSize: 24, lineHeight: 27, letterSpacing: -0.38, textTransform: "uppercase" },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  viewAll: { flexDirection: "row", alignItems: "center", gap: 2 },
  empty: { paddingVertical: spacing.xl },
});

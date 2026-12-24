import React, { useContext, useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import Colors from "@/src/constants/Colors";
import { numeric } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import type { ComparePlayersResponse, PlayerType } from "@/src/data/Types";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";

export const RESULT_PAGE_SIZE = 25;

function formatMarketValue(player?: PlayerType) {
  if (!player) return "-";
  const value = typeof player.value === "string" ? player.value.trim() : "";
  const currency = typeof player.currency === "string" ? player.currency.trim() : "";
  if (!value && !currency) return "-";
  return `${value}${currency ? ` ${currency}` : ""}`.trim();
}

type Props = {
  players: PlayerType[];
  comparison?: ComparePlayersResponse;
  comparedCount: number;
  selectionChanged: boolean;
  isComparing: boolean;
  limit: number;
  setLimit: (limit: number) => void;
};

export default function CompareResults({
  players,
  comparison,
  comparedCount,
  selectionChanged,
  isComparing,
  limit,
  setLimit,
}: Props) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const byId = useMemo(
    () =>
      new Map(
        [...players, ...(comparison?.players ?? [])].map((player) => [player._id, player]),
      ),
    [players, comparison?.players],
  );
  const formatWinners = (ids: string[] = []) =>
    ids.map((id) => getPlayerDisplayName(byId.get(id)) || id).join(", ") || "-";

  return (
    <View style={styles.resultsContainer}>
      {isComparing ? (
        <LoadingSection layout="summary" label="Building comparison" />
      ) : !comparison ? (
        <View style={styles.center}>
          <Text style={{ color: colors.notification }}>
            Run comparison to see metrics and ranking.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.resultsScroll}
          contentContainerStyle={styles.resultsScrollContent}
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="automatic"
        >
          <View
            style={[
              styles.statusCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.text }]}>Comparison status</Text>
            <Text style={[styles.metricText, { color: colors.notification }]}>
              Applied players: {comparedCount}
            </Text>
            {selectionChanged ? (
              <Text style={[styles.metricText, { color: colors.tint }]}>
                Selection changed. Run comparison again to apply updates.
              </Text>
            ) : null}
          </View>

          <View
            style={[
              styles.metricsCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.text }]}>Leaders</Text>
            {[
              { icon: "stats-chart" as const, label: "Highest ELO", ids: comparison.metrics.highestElo, fg: "#10b981", soft: "rgba(16,185,129,0.14)" },
              { icon: "cash" as const, label: "Highest value", ids: comparison.metrics.highestMarketValue, fg: "#f59e0b", soft: "rgba(245,158,11,0.16)" },
              { icon: "hourglass" as const, label: "Youngest", ids: comparison.metrics.youngest, fg: "#8b5cf6", soft: "rgba(139,92,246,0.14)" },
              { icon: "time" as const, label: "Recently updated", ids: comparison.metrics.recentlyUpdated, fg: "#0ea5e9", soft: "rgba(14,165,233,0.14)" },
            ].map((leader) => (
              <View key={leader.label} style={styles.leaderRow}>
                <View style={[styles.leaderIcon, { backgroundColor: leader.soft }]}>
                  <Ionicons name={leader.icon} size={15} color={leader.fg} />
                </View>
                <View style={styles.grow}>
                  <Text style={[styles.leaderLabel, { color: colors.notification }]}>{leader.label}</Text>
                  <Text style={[styles.leaderValue, { color: colors.text }]} numberOfLines={2}>
                    {formatWinners(leader.ids)}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <View
            style={[
              styles.tableCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.text }]}>Results table</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View>
                <View
                  style={[
                    styles.compareTableRow,
                    styles.compareTableHeaderRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Text style={[styles.compareTableHeaderCell, styles.colRank, { color: colors.text }]}>#</Text>
                  <Text style={[styles.compareTableHeaderCell, styles.colPlayer, { color: colors.text }]}>Player</Text>
                  <Text style={[styles.compareTableHeaderCell, styles.colClub, { color: colors.text }]}>Club</Text>
                  <Text style={[styles.compareTableHeaderCell, styles.colPosition, { color: colors.text }]}>Position</Text>
                  <Text style={[styles.compareTableHeaderCell, styles.colAge, { color: colors.text }]}>Age</Text>
                  <Text style={[styles.compareTableHeaderCell, styles.colElo, { color: colors.text }]}>ELO</Text>
                  <Text style={[styles.compareTableHeaderCell, styles.colValue, { color: colors.text }]}>Value</Text>
                  <Text style={[styles.compareTableHeaderCell, styles.colScore, { color: colors.text }]}>Score</Text>
                </View>
                {comparison.ranking.slice(0, limit).map((item, index) => {
                  const player = byId.get(item.playerId);
                  return (
                    <View
                      key={item.playerId}
                      style={[
                        styles.compareTableRow,
                        {
                          borderBottomColor: colors.border,
                          backgroundColor: index % 2 === 0 ? colors.card : colors.surfaceSoft,
                        },
                      ]}
                    >
                      <Text style={[styles.compareTableCell, styles.colRank, numeric, { color: colors.tint, fontWeight: "800" }]}>
                        {index + 1}
                      </Text>
                      <Text style={[styles.compareTableCell, styles.colPlayer, { color: colors.text }]}>
                        {player ? getPlayerDisplayName(player) : item.playerId}
                      </Text>
                      <Text
                        style={[
                          styles.compareTableCell,
                          styles.colClub,
                          { color: colors.notification },
                        ]}
                      >
                        {player?.currentClub || "-"}
                      </Text>
                      <Text
                        style={[
                          styles.compareTableCell,
                          styles.colPosition,
                          { color: colors.notification },
                        ]}
                      >
                        {player?.position || "-"}
                      </Text>
                      <Text style={[styles.compareTableCell, styles.colAge, numeric, { color: colors.text }]}>
                        {typeof player?.age === "number" ? player.age : "-"}
                      </Text>
                      <Text style={[styles.compareTableCell, styles.colElo, numeric, { color: colors.text }]}>
                        {typeof player?.elo === "number" ? player.elo : "-"}
                      </Text>
                      <Text style={[styles.compareTableCell, styles.colValue, numeric, { color: colors.text }]}>
                        {formatMarketValue(player)}
                      </Text>
                      <Text style={[styles.compareTableCell, styles.colScore, numeric, { color: colors.text, fontWeight: "800" }]}>
                        {Number.isFinite(item.score) ? item.score.toFixed(2) : "-"}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
            {comparison.ranking.length > limit ? (
              <Pressable
                onPress={() => setLimit(limit + RESULT_PAGE_SIZE)}
                style={styles.loadMore}
              >
                <Text style={{ color: colors.tint, fontWeight: "700" }}>Show more results</Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  resultsContainer: {
    flex: 1,
  },
  resultsScroll: {
    flex: 1,
  },
  resultsScrollContent: {
    paddingBottom: 24,
  },
  metricsCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  statusCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  tableCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 8,
  },
  metricText: {
    fontSize: 13,
    marginBottom: 4,
  },
  grow: {
    flex: 1,
    minWidth: 0,
  },
  leaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  leaderIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  leaderLabel: {
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  leaderValue: {
    fontSize: 13.5,
    fontWeight: "700",
    marginTop: 1,
  },
  compareTableHeaderRow: {
    borderBottomWidth: 1,
  },
  compareTableRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 42,
    borderBottomWidth: 1,
  },
  compareTableHeaderCell: {
    fontSize: 12,
    fontWeight: "800",
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  compareTableCell: {
    fontSize: 12,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  colRank: {
    width: 50,
    textAlign: "center",
  },
  colPlayer: {
    width: 180,
  },
  colClub: {
    width: 150,
  },
  colPosition: {
    width: 120,
  },
  colAge: {
    width: 65,
    textAlign: "center",
  },
  colElo: {
    width: 75,
    textAlign: "center",
  },
  colValue: {
    width: 120,
  },
  colScore: {
    width: 80,
    textAlign: "center",
  },
  loadMore: {
    alignItems: "center",
    paddingVertical: 10,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

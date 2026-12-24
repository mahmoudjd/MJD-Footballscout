import React, { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import HeadToHead from "@/src/components/compare/HeadToHead";
import PlayerItem from "@/src/components/PlayerItem";
import AppButton from "@/src/components/ui/AppButton";
import CardSurface from "@/src/components/ui/CardSurface";
import { Text } from "@/src/components/ui/Text";
import { spacing, typography } from "@/src/constants/Theme";
import type { ComparePlayersResponse, PlayerType } from "@/src/data/Types";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";

export const RESULT_PAGE_SIZE = 25;

type Props = {
  players: PlayerType[];
  comparison: ComparePlayersResponse;
  comparedCount: number;
  limit: number;
  setLimit: (limit: number) => void;
  onChangePlayers: () => void;
};

/** Two players face each other, more are ranked. */
export default function CompareResults({ players, comparison, comparedCount, limit, setLimit, onChangePlayers }: Props) {
  const colors = useColors();
  const byId = useMemo(
    () => new Map([...players, ...comparison.players].map((player) => [player._id, player])),
    [players, comparison.players],
  );
  const { metrics, ranking } = comparison;
  const names = (ids: string[] = []) => ids.map((id) => getPlayerDisplayName(byId.get(id))).join(", ") || "–";
  const ranked = ranking.slice(0, limit).flatMap(({ playerId, score }) => {
    const player = byId.get(playerId);
    return player ? [{ player, score }] : [];
  });

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
    >
      {comparison.players.length === 2 ? (
        <HeadToHead left={comparison.players[0]} right={comparison.players[1]} />
      ) : (
        <>
          <Text style={{ color: colors.notification }}>{comparedCount} players compared</Text>
          <CardSurface style={styles.leaders}>
            {[
              { label: "Highest ELO", ids: metrics.highestElo },
              { label: "Highest value", ids: metrics.highestMarketValue },
              { label: "Youngest", ids: metrics.youngest },
              { label: "Recently updated", ids: metrics.recentlyUpdated },
            ].map(({ label, ids }) => (
              <View key={label} style={styles.leader}>
                <Text style={[typography.small, { color: colors.notification }]}>{label}</Text>
                <Text numberOfLines={2} style={[typography.label, styles.names, { color: colors.text }]}>{names(ids)}</Text>
              </View>
            ))}
          </CardSurface>
          <View>
            <Text accessibilityRole="header" style={[typography.h2, { color: colors.text }]}>Ranking</Text>
            {ranked.map(({ player, score }, index) => (
              <PlayerItem
                key={player._id}
                player={player}
                rank={index + 1}
                badge={Number.isFinite(score) ? `Score ${score.toFixed(2)}` : "–"}
                last={index === ranked.length - 1}
              />
            ))}
          </View>
          {ranking.length > limit ? (
            <AppButton label="Show more results" variant="ghost" onPress={() => setLimit(limit + RESULT_PAGE_SIZE)} />
          ) : null}
        </>
      )}
      <AppButton label="Change players" icon="add" variant="ghost" onPress={onChangePlayers} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -spacing.lg },
  content: { gap: 22, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  leaders: { gap: 14 },
  leader: { flexDirection: "row", justifyContent: "space-between", gap: spacing.lg },
  names: { flex: 1, textAlign: "right" },
});

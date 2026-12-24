import React from "react";
import { StyleSheet, View } from "react-native";
import { playerClub } from "@/src/components/PlayerItem";
import { toAttributeScore } from "@/src/components/profileComponents/Attributes";
import CardSurface from "@/src/components/ui/CardSurface";
import Portrait from "@/src/components/ui/Portrait";
import { Text } from "@/src/components/ui/Text";
import { fonts, numeric, radius, typography } from "@/src/constants/Theme";
import type { PlayerType } from "@/src/data/Types";
import { formatMarketValue, getPlayerDisplayName, marketValueAmount, positionCode } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";

type Duel = {
  label: string;
  /** Length of the bars; 0 means unknown. */
  amounts: [number, number];
  texts?: [string, string];
  /** Full length of a bar. Defaults to the larger amount. */
  scale?: number;
  /** Neither value is better, for example the age. */
  neutral?: boolean;
};

function DuelBars({ label, amounts, texts, scale, neutral }: Duel) {
  const colors = useColors();
  const max = Math.max(scale ?? 0, ...amounts, 1);
  const [left, right] = texts ?? amounts.map((amount) => (amount ? String(Math.round(amount)) : "–"));
  const loses = (index: 0 | 1) => !neutral && Math.min(...amounts) > 0 && amounts[index] < amounts[1 - index];
  return (
    <View accessible accessibilityLabel={`${label}: ${left} and ${right}`} style={styles.duel}>
      <View style={styles.values}>
        <Text style={[styles.value, numeric, { color: colors.text }]}>{left}</Text>
        <Text style={[typography.small, { color: colors.notification }]}>{label}</Text>
        <Text style={[styles.value, styles.right, numeric, { color: colors.text }]}>{right}</Text>
      </View>
      <View style={styles.bars}>
        {([0, 1] as const).map((index) => (
          <View
            key={index}
            style={[styles.track, { backgroundColor: colors.track }, index === 0 && styles.reversed, loses(index) && styles.loser]}
          >
            <View style={[styles.fill, { backgroundColor: colors.tint, width: `${(amounts[index] / max) * 100}%` }]} />
          </View>
        ))}
      </View>
    </View>
  );
}

function getDuels(left: PlayerType, right: PlayerType): Duel[] {
  const both = <T,>(read: (player: PlayerType) => T): [T, T] => [read(left), read(right)];
  const attribute = (player: PlayerType, name: string) =>
    toAttributeScore(player.playerAttributes?.find((entry) => entry.name === name)?.value);
  return [
    { label: "ELO", amounts: both((player) => player.elo || 0), scale: 100 },
    {
      label: "Value",
      amounts: both((player) => marketValueAmount(player.value, player.currency)),
      texts: both((player) => formatMarketValue(player.value, player.currency)),
    },
    { label: "Age", amounts: both((player) => player.age || 0), scale: 40, neutral: true },
    ...(left.playerAttributes ?? [])
      .map(({ name }) => name)
      .filter((name) => right.playerAttributes?.some((entry) => entry.name === name))
      .map((name) => ({ label: name, amounts: both((player) => attribute(player, name)), scale: 100 })),
  ];
}

export default function HeadToHead({ left, right }: { left: PlayerType; right: PlayerType }) {
  const colors = useColors();
  return (
    <View style={styles.stack}>
      <View style={styles.faces}>
        {[left, right].map((player) => (
          <View key={player._id} style={styles.player}>
            <Portrait image={player.image} name={getPlayerDisplayName(player)} style={styles.portrait} />
            <Text style={[typography.h2, { color: colors.text }]}>{getPlayerDisplayName(player)}</Text>
            <Text style={[typography.small, { color: colors.notification }]}>
              {playerClub(player)} · {positionCode(player.position)}
            </Text>
          </View>
        ))}
      </View>
      <CardSurface style={styles.stack}>
        {getDuels(left, right).map((duel) => <DuelBars key={duel.label} {...duel} />)}
      </CardSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 22 },
  faces: { flexDirection: "row", gap: 14 },
  player: { flex: 1, minWidth: 0, gap: 4 },
  portrait: { width: 136, borderRadius: radius.lg, marginBottom: 6 },
  duel: { gap: 7 },
  values: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  value: { minWidth: 80, fontFamily: fonts.display, fontSize: 26, lineHeight: 29 },
  right: { textAlign: "right" },
  bars: { flexDirection: "row", gap: 6 },
  track: { flex: 1, height: 7, borderRadius: 4, overflow: "hidden" },
  reversed: { alignItems: "flex-end" },
  fill: { height: "100%", borderRadius: 4 },
  loser: { opacity: 0.4 },
});

import React from "react";
import { StyleSheet, View } from "react-native";
import AnimatedBar from "@/src/components/ui/AnimatedBar";
import Badge from "@/src/components/ui/Badge";
import CardSurface from "@/src/components/ui/CardSurface";
import { Text } from "@/src/components/ui/Text";
import { numeric, typography } from "@/src/constants/Theme";
import type { Attribute } from "@/src/data/Types";
import { safeDecodeURIComponent } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";

export function toAttributeScore(value?: string) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0;
}

export default function Attributes({ attributes }: { attributes: Attribute[] }) {
  const colors = useColors();
  const scores = attributes.map(({ name, value }) => ({
    name: safeDecodeURIComponent(name) || "Attribute",
    score: toAttributeScore(value),
  }));
  const overall = Math.round(scores.reduce((sum, { score }) => sum + score, 0) / scores.length);
  return (
    <CardSurface style={styles.card}>
      <View style={styles.row}>
        <Text accessibilityRole="header" style={[typography.h2, styles.label, { color: colors.text }]}>Attributes</Text>
        <Badge>Overall {overall}</Badge>
      </View>
      {scores.map(({ name, score }, index) => (
        <View key={`${name}-${index}`} accessible accessibilityLabel={`${name}: ${score} of 100`} style={styles.item}>
          <View style={styles.row}>
            <Text style={[styles.label, styles.name, { color: colors.text }]}>{name}</Text>
            <Text style={[typography.label, numeric, { color: colors.text }]}>{score}</Text>
          </View>
          <AnimatedBar progress={score} color={colors.tint} trackColor={colors.track} height={7} delay={index * 60} />
        </View>
      ))}
    </CardSurface>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16 },
  item: { gap: 7 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { flex: 1 },
  name: { fontSize: 15, textTransform: "capitalize" },
});

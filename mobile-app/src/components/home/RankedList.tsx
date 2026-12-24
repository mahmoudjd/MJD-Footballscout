import React from "react";
import { StyleSheet, View } from "react-native";
import CardSurface from "@/src/components/ui/CardSurface";
import { Text } from "@/src/components/ui/Text";
import { numeric, spacing, typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

type Props = {
  title: string;
  emptyText: string;
  items: Array<{ label: string; value: number }>;
};

export default function RankedList({ title, emptyText, items }: Props) {
  const colors = useColors();
  const max = Math.max(1, ...items.map(({ value }) => value));
  return (
    <CardSurface style={styles.card}>
      <Text accessibilityRole="header" style={[typography.h2, { color: colors.text }]}>{title}</Text>
      {items.length === 0 ? <Text style={{ color: colors.notification }}>{emptyText}</Text> : null}
      {items.map(({ label, value }) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={styles.item}>
          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>{label}</Text>
            <Text style={[typography.label, numeric, { color: colors.text }]}>{value.toLocaleString("en-GB")}</Text>
          </View>
          <View style={[styles.track, { backgroundColor: colors.track }]}>
            <View style={[styles.track, { backgroundColor: colors.tint, width: `${(value / max) * 100}%` }]} />
          </View>
        </View>
      ))}
    </CardSurface>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14 },
  item: { gap: 7 },
  row: { flexDirection: "row", gap: spacing.md },
  label: { flex: 1, fontSize: 14 },
  track: { height: 7, borderRadius: 4 },
});

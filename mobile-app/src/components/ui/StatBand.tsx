import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { numeric, radius, spacing, typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

export default function StatBand({ stats }: { stats: Array<{ label: string; value: string | number }> }) {
  const colors = useColors();
  return (
    <View style={[styles.band, { backgroundColor: colors.band }]}>
      {stats.map(({ label, value }) => (
        <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={styles.stat}>
          <Text numberOfLines={1} style={[typography.small, { color: colors.notification }]}>{label}</Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={[typography.number, numeric, { color: colors.text }]}
          >
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  stat: { flexShrink: 1, gap: 3 },
});

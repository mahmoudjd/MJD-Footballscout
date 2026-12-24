import React from "react";
import { StyleSheet, View } from "react-native";
import AppButton from "@/src/components/ui/AppButton";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import { Text } from "@/src/components/ui/Text";
import { spacing, typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

export function PlayerListSkeleton({ rows = 5 }: { rows?: number }) {
  return <LoadingSection label="Loading players" rows={rows} />;
}

type EmptyProps = {
  error?: string;
  onAction: () => void;
};

export function PlayerListEmptyState({ error, onAction }: EmptyProps) {
  const colors = useColors();
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={[typography.h2, styles.centered, { color: colors.text }]}>
        {error ? "Players unavailable" : "No matching players"}
      </Text>
      <Text style={[styles.centered, { color: colors.notification }]}>
        {error || "Remove a filter to see more players."}
      </Text>
      <AppButton label={error ? "Try again" : "Reset filters"} variant="ghost" fullWidth={false} onPress={onAction} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: spacing.md, paddingVertical: 48 },
  centered: { textAlign: "center" },
});

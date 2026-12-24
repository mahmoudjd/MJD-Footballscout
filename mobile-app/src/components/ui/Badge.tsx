import React from "react";
import { StyleSheet } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { numeric, radius } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

export type BadgeTone = "green" | "muted" | "danger" | "amber";

export default function Badge({ children, tone = "green" }: { children: React.ReactNode; tone?: BadgeTone }) {
  const colors = useColors();
  const [color, backgroundColor] = {
    green: [colors.badgeText, colors.badge],
    muted: [colors.notification, colors.surfaceSoft],
    danger: [colors.danger, colors.dangerSoft],
    amber: [colors.amber, colors.amberSoft],
  }[tone];
  return (
    <Text numberOfLines={1} style={[styles.badge, numeric, { color, backgroundColor }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "center",
    overflow: "hidden",
    borderRadius: radius.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "700",
  },
});

import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { radius, spacing } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

export default function CardSurface({ children, style }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg },
});

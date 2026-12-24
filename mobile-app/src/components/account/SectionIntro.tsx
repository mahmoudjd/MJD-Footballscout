import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

export default function SectionIntro({ title, subtitle }: { title: string; subtitle?: string }) {
  const colors = useColors();
  return (
    <View style={styles.intro}>
      <Text accessibilityRole="header" style={[typography.h2, { color: colors.text }]}>{title}</Text>
      {subtitle ? <Text style={[typography.small, { color: colors.notification }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({ intro: { gap: 4 } });

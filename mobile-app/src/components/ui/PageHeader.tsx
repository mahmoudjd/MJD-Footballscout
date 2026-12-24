import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

/** The title of a screen; `children` are icon buttons at its right. */
export default function PageHeader({ title, children }: React.PropsWithChildren<{ title: string }>) {
  const colors = useColors();
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={[typography.h1, styles.title, { color: colors.text }]}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 44, flexDirection: "row", alignItems: "center" },
  title: { flex: 1 },
});

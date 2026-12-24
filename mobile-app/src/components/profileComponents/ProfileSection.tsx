import React, { useContext, type PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/src/constants/Colors";
import { AppContext } from "@/src/context/AppContext";

type Props = PropsWithChildren<{
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  title?: string;
}>;

export default function ProfileSection({ icon, title, children }: Props) {
  const { isDark } = useContext(AppContext);
  const palette = Colors[isDark ? "dark" : "light"];
  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
      {title ? (
        <View style={styles.headingRow}>
          <Ionicons name={icon} size={17} color={palette.tint} />
          <Text style={[styles.heading, { color: palette.text }]}>{title}</Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 12 },
  headingRow: { flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 12 },
  heading: { fontSize: 18, fontWeight: "800" },
});

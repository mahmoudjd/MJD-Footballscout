import React, { useContext } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Colors from "@/src/constants/Colors";
import { accentSoft, accentSoftText } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";

type Props = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  subtitle?: string;
  danger?: boolean;
};

export default function SectionIntro({ icon, title, subtitle, danger }: Props) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  return (
    <View style={styles.row}>
      <View
        style={[
          styles.icon,
          { backgroundColor: danger ? "rgba(220,38,38,0.10)" : accentSoft(isDark) },
        ]}
      >
        <Ionicons name={icon} size={18} color={danger ? "#dc2626" : accentSoftText(isDark)} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.notification }]}>{subtitle}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 11, marginBottom: 2 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, minWidth: 0 },
  title: { fontSize: 17, fontWeight: "900", letterSpacing: -0.3 },
  subtitle: { marginTop: 2, fontSize: 12.5, lineHeight: 17 },
});

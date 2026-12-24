import React from "react";
import { StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/src/components/ui/Text";
import { useAuth } from "@/src/context/AuthContext";
import { useColors } from "@/src/utils/useColors";

/** The signed-in user; a person icon without a session. */
export default function Initials() {
  const colors = useColors();
  const words = (useAuth().session?.name ?? "").trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ""].map((word) => word?.[0] ?? "").join("");
  return (
    <View style={[styles.circle, { backgroundColor: colors.badge }]}>
      {initials ? (
        <Text style={[styles.text, { color: colors.badgeText }]}>{initials}</Text>
      ) : (
        <Ionicons name="person-outline" size={19} color={colors.badgeText} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  text: { fontSize: 14, fontWeight: "700", textTransform: "uppercase" },
});

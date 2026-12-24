import React from "react";
import { StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { Text } from "@/src/components/ui/Text";
import { fonts } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

export default function Brand() {
  const colors = useColors();
  return (
    <View accessible accessibilityLabel="MJD Scout" style={styles.brand}>
      <Image source={require("../../../assets/images/shield.png")} tintColor={colors.tint} style={styles.shield} />
      <Text style={[styles.name, { color: colors.text }]}>
        MJD <Text style={[styles.name, { color: colors.tint }]}>Scout</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 6 },
  shield: { width: 32, height: 32 },
  name: { fontFamily: fonts.display, fontSize: 25, lineHeight: 28, letterSpacing: -0.6, textTransform: "uppercase" },
});

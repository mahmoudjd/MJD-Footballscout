import React from "react";
import { Linking, StyleSheet, View } from "react-native";
import Badge from "@/src/components/ui/Badge";
import Portrait from "@/src/components/ui/Portrait";
import { Text } from "@/src/components/ui/Text";
import { fonts, radius, typography } from "@/src/constants/Theme";
import type { PlayerType } from "@/src/data/Types";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";

export default function HeaderProfile({ player }: { player: PlayerType }) {
  const colors = useColors();
  const name = getPlayerDisplayName(player);
  const details = [player.currentClub, player.country, player.number && `#${player.number}`].filter(Boolean).join(" · ");
  return (
    <View style={styles.header}>
      <Portrait image={player.image} name={name} style={styles.portrait} />
      <View style={styles.identity}>
        <Text
          accessibilityRole="header"
          numberOfLines={3}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={[styles.name, { color: colors.text }]}
        >
          {name}
        </Text>
        <Text style={{ color: colors.notification }}>{details}</Text>
        {player.legend ? <View style={styles.legend}><Badge>Legend</Badge></View> : null}
        {player.imageCredit && player.image?.includes(".wikimedia.org/") ? (
          <Text
            accessibilityRole="link"
            style={[typography.small, { color: colors.notification }]}
            onPress={() => void Linking.openURL(player.imageCredit!.url)}
          >
            Photo: {player.imageCredit.text} (cropped)
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 16 },
  portrait: { width: 122, borderRadius: radius.lg },
  identity: { flex: 1, minWidth: 0, gap: 6 },
  name: { fontFamily: fonts.display, fontSize: 42, lineHeight: 44, letterSpacing: -0.67, textTransform: "uppercase" },
  legend: { alignSelf: "flex-start" },
});

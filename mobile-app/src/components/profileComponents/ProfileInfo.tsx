import * as React from "react";
import { Linking, StyleSheet } from "react-native";
import ListRow from "@/src/components/ui/ListRow";
import { Text } from "@/src/components/ui/Text";
import { useColors } from "@/src/utils/useColors";
import { PlayerType } from "../../data/Types";
import { formatMarketValue, getPlayerDisplayName, safeDecodeURIComponent } from "@/src/utils/playerDisplay";

interface Props {
  player: PlayerType;
}

const ProfileInfo = ({ player }: Props) => {
  const displayName = getPlayerDisplayName(player);
  const colors = useColors();

  const openWebsite = React.useCallback(async () => {
    if (!/^https?:\/\//i.test(player.website)) return;
    const canOpen = await Linking.canOpenURL(player.website);
    if (canOpen) {
      await Linking.openURL(player.website);
    }
  }, [player.website]);

  const currentValue = formatMarketValue(player.value, player.currency);
  const ageValue = player.age ? `${player.age} years` : "-";
  const weightValue = typeof player.weight === "number" ? `${player.weight} kg` : "-";
  const heightValue = typeof player.height === "number" ? `${player.height} cm` : "-";
  const bornValue = [player.born, player.birthCountry].filter(Boolean).join(" / ") || "-";
  const capsValue =
    !player.caps || player.caps === "played  /  Goals"
      ? "-"
      : !player.transfermarktId && player.position.includes("Goal")
        ? `${player.caps} conceded`
        : player.caps;

  const items: Array<{
    label: string;
    value: string | number;
    onPress?: () => void;
  }> = [
    { label: "Name", value: displayName },
    { label: "Title", value: safeDecodeURIComponent(player.title) || "-" },
    { label: "Full name", value: safeDecodeURIComponent(player.fullName) || "-" },
    { label: "Age", value: ageValue },
    { label: "Born", value: bornValue },
    { label: "Country", value: player.country || "-" },
    { label: "Other nationality", value: player.otherNation || "-" },
    { label: "Highest market value", value: player.highstValue || "-" },
    { label: "Current market value", value: currentValue || "-" },
    { label: "ELO", value: player.elo || "-" },
    { label: "Current club", value: player.currentClub || "-" },
    { label: "Position", value: player.position || "-" },
    { label: "Preferred foot", value: player.preferredFoot || "-" },
    { label: "Shirt number", value: player.number || "-" },
    { label: "Caps", value: capsValue },
    { label: "Weight", value: weightValue },
    { label: "Height", value: heightValue },
    { label: "Website", value: player.website || "-", onPress: openWebsite },
    { label: "Status", value: player.status || "-" },
  ];

  const visibleItems = items.filter((item) => {
    const normalized = String(item.value ?? "").trim();
    return normalized !== "" && normalized !== "-" && normalized !== "–" && normalized !== "null" && normalized !== "undefined";
  });

  return visibleItems.map(({ label, value, onPress }, index) => (
    <ListRow
      key={label}
      thin
      last={index === visibleItems.length - 1}
      onPress={onPress}
      accessibilityRole={onPress ? "link" : undefined}
    >
      <Text style={[styles.label, { color: colors.notification }]}>{label}</Text>
      <Text style={[styles.value, { color: onPress ? colors.tint : colors.text }]}>{value}</Text>
    </ListRow>
  ));
};

export default ProfileInfo;

const styles = StyleSheet.create({
  label: { fontSize: 15 },
  value: { flex: 1, fontSize: 15, fontWeight: "600", textAlign: "right" },
});

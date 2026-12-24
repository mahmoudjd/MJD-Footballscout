import React from "react";
import { StyleSheet, View } from "react-native";
import ProfileSection from "@/src/components/profileComponents/ProfileSection";
import ListRow from "@/src/components/ui/ListRow";
import { Text } from "@/src/components/ui/Text";
import { typography } from "@/src/constants/Theme";
import type { Transfer } from "@/src/data/Types";
import { safeDecodeURIComponent } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";

function safeText(value: unknown) {
  if (typeof value !== "string") return "-";
  const trimmed = value.trim();
  return trimmed || "-";
}

function formatAmount(amount: unknown) {
  if (typeof amount !== "string" || !amount.trim()) {
    return "Undisclosed";
  }

  const cleaned = amount.trim();
  if (/^\d{4}$/.test(cleaned)) {
    return `Until ${cleaned}`;
  }

  if (/^(\d+ apps?\b|Appearances)/.test(cleaned)) {
    return cleaned;
  }

  if (cleaned.toLowerCase() === "free transfer") {
    return "Free Transfer";
  }

  const normalized = cleaned.replace(/€/g, "").trim();
  const compactAmountMatch = normalized.match(/^(\d+(?:\.\d+)?)([mk])$/i);
  if (compactAmountMatch) {
    return `€${normalized.toUpperCase()}`;
  }

  const numericProbe = normalized
    .replace(",", ".")
    .replace(/\s+/g, "")
    .replace(/[^0-9.-]/g, "");
  const parsed = Number.parseFloat(numericProbe);
  if (Number.isFinite(parsed) && parsed > 0 && parsed < 1000) {
    return `${normalized} €`;
  }

  return `€${normalized}`;
}

export default function Transfers({ transfers, title = "Transfers" }: { transfers: Transfer[]; title?: string }) {
  const colors = useColors();
  return (
    <ProfileSection title={title}>
      {transfers.map(({ season, team, amount }, index) => (
        <ListRow key={`${season}-${team}-${index}`} last={index === transfers.length - 1}>
          <View style={styles.team}>
            <Text style={[typography.rowTitle, { color: colors.text }]}>{safeDecodeURIComponent(safeText(team))}</Text>
            <Text style={[typography.small, { color: colors.notification }]}>{safeText(season)}</Text>
          </View>
          <Text style={[typography.label, styles.amount, { color: colors.text }]}>{formatAmount(amount)}</Text>
        </ListRow>
      ))}
    </ProfileSection>
  );
}

const styles = StyleSheet.create({
  team: { flex: 1, minWidth: 0 },
  amount: { flexShrink: 1, maxWidth: "45%", textAlign: "right" },
});

import React from "react";
import { StyleSheet, View } from "react-native";
import ProfileSection from "@/src/components/profileComponents/ProfileSection";
import Badge from "@/src/components/ui/Badge";
import ListRow from "@/src/components/ui/ListRow";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import { Text } from "@/src/components/ui/Text";
import { typography } from "@/src/constants/Theme";
import { usePlayerHistory } from "@/src/queries/players";
import { formatTimestamp } from "@/src/utils/formatTimestamp";
import { useColors } from "@/src/utils/useColors";

const alertTone: Record<string, "danger" | "amber" | "muted"> = { high: "danger", medium: "amber" };

export default function HistoryTab({ playerId }: { playerId: string }) {
  const colors = useColors();
  const { data, isLoading } = usePlayerHistory(playerId);
  const muted = [typography.small, { color: colors.notification }];

  if (isLoading) return <LoadingSection layout="list" label="Loading player history" />;
  if (!data) return <Text style={{ color: colors.notification }}>Player history unavailable.</Text>;
  return (
    <View style={styles.sections}>
      <ProfileSection title="Alerts">
        {data.alerts.length === 0 ? <Text style={{ color: colors.notification }}>No notable alerts yet.</Text> : null}
        {data.alerts.map((alert, index) => (
          <ListRow key={`${alert.type}-${alert.timestamp}-${index}`} last={index === data.alerts.length - 1}>
            <View style={styles.text}>
              <Text style={[typography.rowTitle, { color: colors.text }]}>{alert.message}</Text>
              <Text style={muted}>{formatTimestamp(alert.timestamp)}</Text>
            </View>
            <Badge tone={alertTone[alert.severity] ?? "muted"}>{alert.severity}</Badge>
          </ListRow>
        ))}
      </ProfileSection>
      <ProfileSection title="Timeline">
        {data.history.length === 0 ? <Text style={{ color: colors.notification }}>No history available.</Text> : null}
        {data.history.map((entry, index) => {
          const delta = entry.eloDelta || 0;
          const changes = [
            entry.valueChanged && `Value ${entry.oldValue || "–"} → ${entry.newValue || "–"}`,
            entry.clubChanged && `Club ${entry.oldClub || "–"} → ${entry.newClub || "–"}`,
          ].filter(Boolean);
          return (
            <ListRow key={entry._id} last={index === data.history.length - 1}>
              <View style={styles.text}>
                <Text style={[typography.rowTitle, { color: colors.text }]}>{formatTimestamp(entry.timestamp)}</Text>
                <Text style={muted}>{changes.join("\n") || "Value and club unchanged"}</Text>
              </View>
              <Badge tone={delta > 0 ? "green" : delta < 0 ? "danger" : "muted"}>
                ELO {delta > 0 ? `+${delta}` : delta}
              </Badge>
            </ListRow>
          );
        })}
      </ProfileSection>
    </View>
  );
}

const styles = StyleSheet.create({ sections: { gap: 22 }, text: { flex: 1, minWidth: 0, gap: 1 } });

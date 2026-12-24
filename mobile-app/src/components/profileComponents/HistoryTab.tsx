import React, { useContext } from "react";
import { StyleSheet, Text, View } from "react-native";
import ProfileSection from "@/src/components/profileComponents/ProfileSection";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import Colors from "@/src/constants/Colors";
import { AppContext } from "@/src/context/AppContext";
import { usePlayerHistory } from "@/src/queries/players";
import { formatTimestamp } from "@/src/utils/formatTimestamp";

function formatEloDelta(value: number | null | undefined) {
  if (typeof value !== "number" || value === 0) return "0";
  return value > 0 ? `+${value}` : `${value}`;
}

export default function HistoryTab({ playerId }: { playerId: string }) {
  const { isDark } = useContext(AppContext);
  const palette = Colors[isDark ? "dark" : "light"];
  const query = usePlayerHistory(playerId);
  const historyData = query.data;

  return (
    <ProfileSection icon="pulse-outline" title="History & Alerts">
      {query.isLoading ? (
        <LoadingSection layout="list" label="Loading player history" />
      ) : !historyData ? (
        <Text style={{ color: palette.notification }}>Player history unavailable.</Text>
      ) : (
        <>
          <Text style={[styles.formTitle, { color: palette.text }]}>Recent alerts</Text>
          {historyData.alerts.length === 0 ? (
            <Text style={{ color: palette.notification }}>No notable alerts yet.</Text>
          ) : (
            historyData.alerts.map((alert, index) => (
              <View
                key={`${alert.type}-${alert.timestamp}-${index}`}
                style={[
                  styles.alertItem,
                  {
                    backgroundColor:
                      alert.severity === "high"
                        ? "rgba(239,68,68,0.12)"
                        : alert.severity === "medium"
                          ? "rgba(245,158,11,0.12)"
                          : "rgba(8,145,178,0.12)",
                    borderColor:
                      alert.severity === "high"
                        ? "#ef4444"
                        : alert.severity === "medium"
                          ? "#f59e0b"
                          : "#0891b2",
                  },
                ]}
              >
                <Text style={{ color: palette.text, fontWeight: "700" }}>{alert.message}</Text>
                <Text style={{ color: palette.notification, fontSize: 12 }}>
                  {formatTimestamp(alert.timestamp)}
                </Text>
              </View>
            ))
          )}

          <Text style={[styles.formTitle, { color: palette.text, marginTop: 10 }]}>Timeline</Text>
          {historyData.history.length === 0 ? (
            <Text style={{ color: palette.notification }}>No history available.</Text>
          ) : (
            historyData.history.map((entry) => (
              <View
                key={entry._id}
                style={[styles.historyRow, { borderColor: palette.border, backgroundColor: palette.background }]}
              >
                <Text style={{ color: palette.notification, fontSize: 12 }}>
                  {formatTimestamp(entry.timestamp)}
                </Text>
                <Text
                  style={{
                    marginTop: 3,
                    color:
                      (entry.eloDelta || 0) > 0
                        ? "#16a34a"
                        : (entry.eloDelta || 0) < 0
                          ? "#ef4444"
                          : palette.text,
                    fontWeight: "700",
                  }}
                >
                  ELO: {formatEloDelta(entry.eloDelta)}
                </Text>
                <Text style={{ color: palette.notification, marginTop: 2 }}>
                  Value: {entry.valueChanged ? `${entry.oldValue || "-"} -> ${entry.newValue || "-"}` : "-"}
                </Text>
                <Text style={{ color: palette.notification }}>
                  Club: {entry.clubChanged ? `${entry.oldClub || "-"} -> ${entry.newClub || "-"}` : "-"}
                </Text>
              </View>
            ))
          )}
        </>
      )}
    </ProfileSection>
  );
}

const styles = StyleSheet.create({
  formTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  alertItem: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 6,
  },
  historyRow: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 8,
  },
});

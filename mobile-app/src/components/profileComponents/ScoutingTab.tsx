import React, { useContext } from "react";
import { Alert, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ProfileSection from "@/src/components/profileComponents/ProfileSection";
import AppButton from "@/src/components/ui/AppButton";
import AppSelect from "@/src/components/ui/AppSelect";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import Colors from "@/src/constants/Colors";
import { numeric, radius, spacing } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import { useAuth } from "@/src/context/AuthContext";
import type { ScoutingDecision, ScoutingReport } from "@/src/data/Types";
import { usePlayerReports, useReportMutations } from "@/src/queries/players";
import { formatTimestamp } from "@/src/utils/formatTimestamp";
import { showError } from "@/src/utils/showError";

export type ReportDraft = {
  rating: string;
  decision: ScoutingDecision;
  strengths: string;
  weaknesses: string;
  notes: string;
};

function toDraft(report?: ScoutingReport): ReportDraft {
  return {
    rating: String(report?.rating ?? 7),
    decision: report?.decision ?? "watch",
    strengths: report?.strengths.join(", ") ?? "",
    weaknesses: report?.weaknesses.join(", ") ?? "",
    notes: report?.notes || "",
  };
}

function toTagList(raw: string) {
  return raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function getDecisionColor(decision: string, isDark: boolean) {
  if (decision === "sign") return isDark ? "#22c55e" : "#15803d";
  if (decision === "reject") return isDark ? "#f87171" : "#dc2626";
  return isDark ? "#c9e265" : "#0e7490";
}

type Props = {
  playerId: string;
  /** Unsaved input; `null` when nothing was changed. Kept outside so that it survives a tab switch. */
  draft: ReportDraft | null;
  setDraft: (draft: ReportDraft | null) => void;
};

export default function ScoutingTab({ playerId, draft, setDraft }: Props) {
  const { isDark } = useContext(AppContext);
  const palette = Colors[isDark ? "dark" : "light"];
  const { session } = useAuth();
  const query = usePlayerReports(playerId);
  const reportsData = query.data;
  const { save, remove } = useReportMutations(playerId);
  const ownReport = reportsData?.reports.find((report) => report.userId === session?.id);
  const form = draft ?? toDraft(ownReport);
  const inputStyle = [
    styles.formInput,
    { color: palette.text, borderColor: palette.border, backgroundColor: palette.card },
  ];

  // Awaited instead of callbacks: the result must also be reported after a tab switch.
  const submit = async () => {
    const rating = Number(form.rating);
    if (!Number.isFinite(rating) || rating < 1 || rating > 10) {
      Alert.alert("Validation", "Rating must be between 1 and 10.");
      return;
    }
    try {
      await save.mutateAsync({
        rating,
        decision: form.decision,
        strengths: toTagList(form.strengths),
        weaknesses: toTagList(form.weaknesses),
        notes: form.notes.trim(),
      });
      setDraft(null);
      Alert.alert("Success", "Scouting report saved.");
    } catch (error) {
      showError("Error", error);
    }
  };

  const removeReport = async (reportId: string) => {
    try {
      await remove.mutateAsync(reportId);
      setDraft(null);
      Alert.alert("Success", "Scouting report deleted.");
    } catch (error) {
      showError("Error", error);
    }
  };

  const confirmDelete = (reportId: string) =>
    Alert.alert("Delete report", "Are you sure you want to delete your scouting report?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => removeReport(reportId) },
    ]);

  return (
    <ProfileSection icon="clipboard-outline" title="Scouting Reports">
      {query.isLoading ? (
        <LoadingSection layout="summary" label="Loading scouting reports" rows={3} />
      ) : !reportsData ? (
        <Text style={{ color: palette.notification }}>Reports unavailable.</Text>
      ) : (
        <>
          <View style={styles.summaryGrid}>
            {[
              { icon: "documents-outline" as const, label: "Reports", value: reportsData.summary.totalReports || 0, fg: "#0ea5e9", soft: "rgba(14,165,233,0.14)" },
              { icon: "star" as const, label: "Avg rating", value: reportsData.summary.averageRating ?? "-", fg: "#f59e0b", soft: "rgba(245,158,11,0.16)" },
              { icon: "checkmark-circle" as const, label: "Sign", value: reportsData.summary.decisions.sign || 0, fg: "#10b981", soft: "rgba(16,185,129,0.14)" },
              { icon: "close-circle" as const, label: "Reject", value: reportsData.summary.decisions.reject || 0, fg: "#f43f5e", soft: "rgba(244,63,94,0.14)" },
            ].map((card) => (
              <View key={card.label} style={[styles.summaryItem, { borderColor: palette.border, backgroundColor: palette.background }]}>
                <View style={styles.summaryTop}>
                  <View style={[styles.summaryIcon, { backgroundColor: card.soft }]}>
                    <Ionicons name={card.icon} size={14} color={card.fg} />
                  </View>
                  <Text style={[styles.summaryLabel, { color: palette.notification }]}>{card.label}</Text>
                </View>
                <Text style={[styles.summaryValue, numeric, { color: palette.text }]}>{card.value}</Text>
              </View>
            ))}
          </View>

          <View style={[styles.formBox, { borderColor: palette.border, backgroundColor: palette.background }]}>
            <Text style={[styles.formTitle, { color: palette.text }]}>Your evaluation</Text>
            <View style={styles.formRow}>
              <TextInput
                value={form.rating}
                onChangeText={(rating) => setDraft({ ...form, rating })}
                placeholder="Rating (1-10)"
                keyboardType="number-pad"
                style={inputStyle}
                placeholderTextColor={palette.notification}
              />
              <View style={{ flex: 1 }}>
                <AppSelect
                  placeholder="Decision"
                  options={[
                    { value: "watch", label: "Watch" },
                    { value: "sign", label: "Sign" },
                    { value: "reject", label: "Reject" },
                  ]}
                  value={form.decision}
                  onChange={(value) => setDraft({ ...form, decision: value as ScoutingDecision })}
                />
              </View>
            </View>
            <TextInput
              value={form.strengths}
              onChangeText={(strengths) => setDraft({ ...form, strengths })}
              placeholder="Strengths, comma separated"
              style={inputStyle}
              placeholderTextColor={palette.notification}
            />
            <TextInput
              value={form.weaknesses}
              onChangeText={(weaknesses) => setDraft({ ...form, weaknesses })}
              placeholder="Weaknesses, comma separated"
              style={inputStyle}
              placeholderTextColor={palette.notification}
            />
            <TextInput
              value={form.notes}
              onChangeText={(notes) => setDraft({ ...form, notes })}
              placeholder="Notes"
              multiline
              numberOfLines={3}
              style={[inputStyle, styles.notesInput]}
              placeholderTextColor={palette.notification}
            />
            <View style={styles.actionRow}>
              <AppButton
                label="Save report"
                icon="save-outline"
                size="md"
                fullWidth={false}
                style={styles.actionPrimary}
                loading={save.isPending}
                disabled={save.isPending}
                onPress={submit}
              />
              {ownReport ? (
                <AppButton
                  label="Delete my report"
                  icon="trash-outline"
                  variant="danger"
                  size="md"
                  fullWidth={false}
                  loading={remove.isPending}
                  disabled={remove.isPending}
                  onPress={() => confirmDelete(ownReport._id)}
                />
              ) : null}
            </View>
          </View>

          <View style={styles.reportsList}>
            {reportsData.reports.length === 0 ? (
              <Text style={{ color: palette.notification }}>No scouting reports yet.</Text>
            ) : (
              reportsData.reports.map((report) => (
                <View
                  key={report._id}
                  style={[styles.reportItem, { borderColor: palette.border, backgroundColor: palette.background }]}
                >
                  <Text style={{ color: getDecisionColor(report.decision, isDark), fontWeight: "800" }}>
                    Rating {report.rating}/10 • {report.decision.toUpperCase()}
                  </Text>
                  <Text
                    style={{
                      color: palette.notification,
                      marginTop: 2,
                      fontSize: 12,
                    }}
                  >
                    Updated {formatTimestamp(report.updatedAt)}
                  </Text>
                  <Text
                    style={{
                      color: palette.notification,
                      marginTop: 6,
                    }}
                  >
                    {report.notes || "No notes provided."}
                  </Text>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ProfileSection>
  );
}

const styles = StyleSheet.create({
  summaryGrid: {
    marginTop: 2,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  summaryItem: {
    flexGrow: 1,
    flexBasis: "47%",
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 8,
  },
  summaryIcon: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryLabel: {
    flex: 1,
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.4,
  },
  formBox: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  formTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  formRow: {
    flexDirection: "row",
    gap: 8,
  },
  formInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 14,
  },
  notesInput: {
    minHeight: 90,
    textAlignVertical: "top",
  },
  actionRow: {
    marginTop: 2,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  actionPrimary: {
    flexGrow: 1,
  },
  reportsList: {
    marginTop: 10,
    gap: 8,
  },
  reportItem: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
});

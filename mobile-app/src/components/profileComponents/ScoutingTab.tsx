import React from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import ProfileSection from "@/src/components/profileComponents/ProfileSection";
import AppButton from "@/src/components/ui/AppButton";
import AppSelect from "@/src/components/ui/AppSelect";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import Badge from "@/src/components/ui/Badge";
import CardSurface from "@/src/components/ui/CardSurface";
import Field from "@/src/components/ui/Field";
import ListRow from "@/src/components/ui/ListRow";
import StatBand from "@/src/components/ui/StatBand";
import { spacing, typography } from "@/src/constants/Theme";
import { useAuth } from "@/src/context/AuthContext";
import type { ScoutingDecision, ScoutingReport } from "@/src/data/Types";
import { usePlayerReports, useReportMutations } from "@/src/queries/players";
import { useColors } from "@/src/utils/useColors";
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

const decisionTone = { sign: "green", watch: "muted", reject: "danger" } as const;

type Props = {
  playerId: string;
  /** Unsaved input; `null` when nothing was changed. Kept outside so that it survives a tab switch. */
  draft: ReportDraft | null;
  setDraft: (draft: ReportDraft | null) => void;
};

export default function ScoutingTab({ playerId, draft, setDraft }: Props) {
  const palette = useColors();
  const { session } = useAuth();
  const query = usePlayerReports(playerId);
  const reportsData = query.data;
  const { save, remove } = useReportMutations(playerId);
  const ownReport = reportsData?.reports.find((report) => report.userId === session?.id);
  const form = draft ?? toDraft(ownReport);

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
    <ProfileSection title="Scouting reports">
      {query.isLoading ? (
        <LoadingSection layout="summary" label="Loading scouting reports" rows={3} />
      ) : !reportsData ? (
        <Text style={{ color: palette.notification }}>Reports unavailable.</Text>
      ) : (
        <>
          <StatBand
            stats={[
              { label: "Reports", value: reportsData.summary.totalReports || 0 },
              { label: "Rating", value: reportsData.summary.averageRating ?? "–" },
              { label: "Sign", value: reportsData.summary.decisions.sign || 0 },
              { label: "Reject", value: reportsData.summary.decisions.reject || 0 },
            ]}
          />

          <CardSurface style={styles.form}>
            <Text style={[typography.rowTitle, { color: palette.text }]}>Your evaluation</Text>
            <View style={styles.formRow}>
              <Field
                value={form.rating}
                onChangeText={(rating) => setDraft({ ...form, rating })}
                placeholder="Rating (1-10)"
                keyboardType="number-pad"
                style={styles.grow}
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
            <Field
              value={form.strengths}
              onChangeText={(strengths) => setDraft({ ...form, strengths })}
              placeholder="Strengths, comma separated"
            />
            <Field
              value={form.weaknesses}
              onChangeText={(weaknesses) => setDraft({ ...form, weaknesses })}
              placeholder="Weaknesses, comma separated"
            />
            <Field
              value={form.notes}
              onChangeText={(notes) => setDraft({ ...form, notes })}
              placeholder="Notes"
              multiline
              numberOfLines={3}
            />
            <View style={styles.actionRow}>
              <AppButton
                label="Save report"
                icon="save-outline"
                size="md"
                fullWidth={false}
                grow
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
          </CardSurface>

          <View>
            {reportsData.reports.length === 0 ? (
              <Text style={{ color: palette.notification }}>No scouting reports yet.</Text>
            ) : (
              reportsData.reports.map((report, index) => (
                <ListRow key={report._id} last={index === reportsData.reports.length - 1}>
                  <View style={styles.grow}>
                    <Text style={[typography.rowTitle, { color: palette.text }]}>Rating {report.rating}/10</Text>
                    <Text style={[typography.small, { color: palette.notification }]}>
                      Updated {formatTimestamp(report.updatedAt)}
                    </Text>
                    <Text style={[styles.notes, { color: palette.text }]}>{report.notes || "No notes provided."}</Text>
                  </View>
                  <Badge tone={decisionTone[report.decision]}>{report.decision}</Badge>
                </ListRow>
              ))
            )}
          </View>
        </>
      )}
    </ProfileSection>
  );
}

const styles = StyleSheet.create({
  form: { marginTop: spacing.lg, marginBottom: spacing.lg, gap: 10 },
  formRow: { flexDirection: "row", gap: 10 },
  grow: { flex: 1, minWidth: 0 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  notes: { marginTop: 6, lineHeight: 20 },
});

import React, { useContext } from "react";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AccountField from "@/src/components/account/AccountField";
import MfaCard from "@/src/components/account/MfaCard";
import SectionIntro from "@/src/components/account/SectionIntro";
import AppButton from "@/src/components/ui/AppButton";
import CardSurface from "@/src/components/ui/CardSurface";
import Colors from "@/src/constants/Colors";
import { accentSoft, accentSoftText, radius, spacing } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import type { AccountProfile } from "@/src/data/Types";
import { useRename, useSetEmailPreference, type EmailPreference } from "@/src/queries/account";
import { showError } from "@/src/utils/showError";

function formatMemberSince(value?: string) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

type Props = {
  profile: AccountProfile;
  providerLabel: string;
  /** The unsaved name; `null` when it was not changed. */
  nameDraft: string | null;
  setNameDraft: (name: string | null) => void;
};

export default function OverviewTab({ profile, providerLabel, nameDraft, setNameDraft }: Props) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const rename = useRename();
  const setPreference = useSetEmailPreference();
  const name = nameDraft ?? profile.name;
  const nameIsDirty = name.trim() !== profile.name.trim();

  const saveName = () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Enter the display name you want to use.");
      return;
    }
    rename.mutate(name.trim(), {
      onSuccess: () => {
        setNameDraft(null);
        Alert.alert("Success", "Profile updated successfully.");
      },
      onError: (error) => showError("Error", error),
    });
  };

  const togglePreference = (key: EmailPreference, value: boolean) =>
    setPreference.mutate(
      { key, value },
      { onError: () => Alert.alert("Error", "Email preferences could not be updated.") },
    );

  const facts: Array<{
    icon: React.ComponentProps<typeof Ionicons>["name"];
    label: string;
    value: string;
  }> = [
    { icon: "id-card-outline", label: "Role", value: profile.role },
    { icon: "lock-closed-outline", label: "Sign-in", value: providerLabel },
    { icon: "calendar-outline", label: "Member since", value: formatMemberSince(profile.createdAt) },
    {
      icon: "mail-outline",
      label: "Email status",
      value: profile.emailVerified ? "Verified" : "Verification required",
    },
  ];

  return (
    <>
      {/* Personal information */}
      <CardSurface style={styles.sectionCard}>
        <SectionIntro
          icon="person-circle-outline"
          title="Personal Information"
          subtitle="Control the identity displayed throughout your scouting workspace."
        />

        <AccountField
          label="Display name"
          value={name}
          onChangeText={setNameDraft}
          placeholder="Example: Alex Morgan"
          maxLength={80}
          autoCapitalize="words"
        />
        <AccountField
          label="Email address"
          spaced
          value={profile.email}
          editable={false}
          style={[styles.inputDisabled, { color: colors.notification, backgroundColor: colors.surfaceSoft }]}
        />
        <Text style={[styles.fieldHint, { color: colors.notification }]}>
          Your sign-in provider manages this email address.
        </Text>
        <View style={styles.buttonRow}>
          <AppButton
            label="Save changes"
            icon="save-outline"
            size="md"
            fullWidth={false}
            style={styles.buttonGrow}
            loading={rename.isPending}
            disabled={!nameIsDirty || rename.isPending}
            onPress={saveName}
          />
          {nameIsDirty ? (
            <AppButton
              label="Discard"
              variant="ghost"
              size="md"
              fullWidth={false}
              onPress={() => setNameDraft(null)}
            />
          ) : null}
        </View>
      </CardSurface>

      {/* Account snapshot */}
      <CardSurface style={styles.sectionCard}>
        <SectionIntro
          icon="sparkles-outline"
          title="Account Snapshot"
          subtitle="Your membership and sign-in details."
        />
        <View style={styles.factList}>
          {facts.map((fact) => (
            <View
              key={fact.label}
              style={[styles.factRow, { borderColor: colors.border, backgroundColor: colors.background }]}
            >
              <View style={[styles.factIcon, { backgroundColor: accentSoft(isDark) }]}>
                <Ionicons name={fact.icon} size={15} color={accentSoftText(isDark)} />
              </View>
              <View style={styles.factText}>
                <Text style={[styles.factLabel, { color: colors.notification }]}>{fact.label}</Text>
                <Text style={[styles.factValue, { color: colors.text }]} numberOfLines={1}>
                  {fact.value}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </CardSurface>

      {/* Email notifications */}
      <CardSurface style={styles.sectionCard}>
        <SectionIntro
          icon="notifications-outline"
          title="Email Notifications"
          subtitle="Control important account and security alerts."
        />
        <View style={[styles.toggleRow, { borderColor: colors.border, backgroundColor: colors.background }]}>
          <View style={styles.toggleText}>
            <Text style={[styles.toggleTitle, { color: colors.text }]}>Account & security emails</Text>
            <Text style={[styles.toggleSubtitle, { color: colors.notification }]}>
              Alerts for password changes, MFA changes and other sensitive actions.
            </Text>
          </View>
          <Switch
            value={profile.securityEmailsEnabled}
            disabled={setPreference.isPending}
            onValueChange={(value) => togglePreference("securityEmailsEnabled", value)}
            trackColor={{ false: "#94a3b8", true: colors.tint }}
            thumbColor="#f8fafc"
          />
        </View>
        <View style={[styles.toggleRow, { borderColor: colors.border, backgroundColor: colors.background }]}>
          <View style={styles.toggleText}>
            <Text style={[styles.toggleTitle, { color: colors.text }]}>Getting-started emails</Text>
            <Text style={[styles.toggleSubtitle, { color: colors.notification }]}>
              Two short guides about watchlists and recruitment planning.
            </Text>
          </View>
          <Switch
            value={profile.onboardingEmailsEnabled}
            disabled={setPreference.isPending}
            onValueChange={(value) => togglePreference("onboardingEmailsEnabled", value)}
            trackColor={{ false: "#94a3b8", true: colors.tint }}
            thumbColor="#f8fafc"
          />
        </View>
      </CardSurface>

      <MfaCard profile={profile} />
    </>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    gap: 10,
  },
  fieldHint: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 16,
  },
  inputDisabled: {
    opacity: 0.85,
  },
  buttonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: 14,
  },
  buttonGrow: {
    flexGrow: 1,
  },
  factList: {
    gap: 8,
  },
  factRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  factIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  factText: {
    flex: 1,
    minWidth: 0,
  },
  factLabel: {
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  factValue: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "800",
    textTransform: "capitalize",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  toggleText: {
    flex: 1,
    minWidth: 0,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  toggleSubtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
  },
});

import React from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import AccountField from "@/src/components/account/AccountField";
import MfaCard from "@/src/components/account/MfaCard";
import SectionIntro from "@/src/components/account/SectionIntro";
import AppButton from "@/src/components/ui/AppButton";
import CardSurface from "@/src/components/ui/CardSurface";
import ListRow from "@/src/components/ui/ListRow";
import SwitchRow from "@/src/components/ui/SwitchRow";
import { spacing, typography } from "@/src/constants/Theme";
import type { AccountProfile } from "@/src/data/Types";
import { useRename, useSetEmailPreference, type EmailPreference } from "@/src/queries/account";
import { showError } from "@/src/utils/showError";
import { managedByProvider } from "@/src/utils/managedBy";
import { useColors } from "@/src/utils/useColors";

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
  const colors = useColors();
  const managedBy = managedByProvider(profile.authProvider);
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

  const facts = [
    { label: "Role", value: profile.role },
    { label: "Sign-in", value: providerLabel },
    { label: "Member since", value: formatMemberSince(profile.createdAt) },
    { label: "Email status", value: profile.emailVerified ? "Verified" : "Verification required" },
  ];

  return (
    <>
      <CardSurface style={styles.sectionCard}>
        <SectionIntro
          title="Personal information"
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
          style={{ color: colors.notification }}
        />
        <Text style={[typography.small, { color: colors.notification }]}>
          {managedBy ? `${managedBy} manages this email address.` : "This email address can't be changed here."}
        </Text>
        <View style={styles.buttonRow}>
          <AppButton
            label="Save changes"
            icon="save-outline"
            size="md"
            fullWidth={false}
            grow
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

      <View>
        <SectionIntro title="Account" />
        {facts.map((fact, index) => (
          <ListRow key={fact.label} thin last={index === facts.length - 1}>
            <Text style={[styles.grow, { color: colors.notification }]}>{fact.label}</Text>
            <Text style={[typography.label, styles.factValue, { color: colors.text }]}>{fact.value}</Text>
          </ListRow>
        ))}
      </View>

      <View>
        <SectionIntro title="Emails" />
        <SwitchRow
          title="Account & security emails"
          subtitle="Alerts for password changes, MFA changes and other sensitive actions."
          value={profile.securityEmailsEnabled}
          disabled={setPreference.isPending}
          onValueChange={(value) => togglePreference("securityEmailsEnabled", value)}
        />
        <SwitchRow
          last
          title="Getting-started emails"
          subtitle="Two short guides about watchlists and recruitment planning."
          value={profile.onboardingEmailsEnabled}
          disabled={setPreference.isPending}
          onValueChange={(value) => togglePreference("onboardingEmailsEnabled", value)}
        />
      </View>

      <MfaCard profile={profile} />
    </>
  );
}

const styles = StyleSheet.create({
  sectionCard: { gap: 14 },
  buttonRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  grow: { flex: 1 },
  factValue: { textTransform: "capitalize" },
});

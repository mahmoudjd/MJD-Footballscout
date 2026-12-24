import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import DeleteAccountTab from "@/src/components/account/DeleteAccountTab";
import OverviewTab from "@/src/components/account/OverviewTab";
import SecurityTab from "@/src/components/account/SecurityTab";
import AppButton from "@/src/components/ui/AppButton";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import Badge from "@/src/components/ui/Badge";
import CardSurface from "@/src/components/ui/CardSurface";
import Initials from "@/src/components/ui/Initials";
import LoadingState, { LoadingSection } from "@/src/components/ui/LoadingState";
import ScreenHeader from "@/src/components/nav/ScreenHeader";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import UnderlineTabs from "@/src/components/ui/UnderlineTabs";
import { spacing, typography } from "@/src/constants/Theme";
import { useAuth } from "@/src/context/AuthContext";
import { useProfile } from "@/src/queries/account";
import { managedByProvider } from "@/src/utils/managedBy";
import { errorMessage } from "@/src/utils/showError";
import { useColors } from "@/src/utils/useColors";

type AccountTab = "overview" | "security" | "danger";

const ACCOUNT_TABS: Array<{ key: AccountTab; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "security", label: "Security" },
  { key: "danger", label: "Account" },
];

export default function AccountProfileScreen() {
  const colors = useColors();
  const { session, isAuthenticated, isAuthReady } = useAuth();
  const profileQuery = useProfile();
  const profile = profileQuery.data;
  const [activeTab, setActiveTab] = useState<AccountTab>("overview");
  const [nameDraft, setNameDraft] = useState<string | null>(null);

  const displayName = (nameDraft ?? profile?.name ?? session?.name ?? "").trim() || "Account";
  const managedBy = managedByProvider(profile?.authProvider);
  const providerLabel = managedBy ?? "Email & Password";

  if (!isAuthReady) {
    return <LoadingState layout="profile" label="Loading profile" />;
  }

  if (!isAuthenticated) {
    return <AuthRequiredState message="Sign in to manage your profile and security settings." />;
  }

  return (
    <ScreenContainer edgeToEdge>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader title="My account" />
        <View style={styles.identity}>
          <Initials />
          <View style={styles.grow}>
            <Text numberOfLines={1} style={[typography.rowTitle, { color: colors.text }]}>{displayName}</Text>
            <Text numberOfLines={1} style={[typography.small, { color: colors.notification }]}>
              {profile?.email || session?.email || ""}
            </Text>
          </View>
          {profile?.mfaEnabled ? <Badge>MFA</Badge> : null}
        </View>

        <UnderlineTabs tabs={ACCOUNT_TABS} value={activeTab} onChange={setActiveTab} />

        {profileQuery.isLoadingError ? (
          <CardSurface style={styles.sectionCard}>
            <Text style={{ color: colors.danger }}>{errorMessage(profileQuery.error)}</Text>
            <AppButton label="Try again" variant="ghost" size="md" onPress={() => void profileQuery.refetch()} />
          </CardSurface>
        ) : !profile ? (
          <LoadingSection layout="form" label="Loading account details" rows={2} />
        ) : (
          // Every tab stays mounted: recovery codes and typed text must survive a switch.
          <>
            <View style={activeTab === "overview" ? styles.tab : styles.hidden}>
              <OverviewTab
                profile={profile}
                providerLabel={providerLabel}
                nameDraft={nameDraft}
                setNameDraft={setNameDraft}
              />
            </View>
            <View style={activeTab === "security" ? styles.tab : styles.hidden}>
              <SecurityTab managedBy={managedBy} />
            </View>
            <View style={activeTab === "danger" ? styles.tab : styles.hidden}>
              <DeleteAccountTab managedBy={managedBy} />
            </View>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: 22, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  identity: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1, minWidth: 0 },
  sectionCard: { gap: 10 },
  tab: { gap: 22 },
  hidden: { display: "none" },
});

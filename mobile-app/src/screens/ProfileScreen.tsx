import React, { useContext, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import DeactivateTab from "@/src/components/account/DeactivateTab";
import OverviewTab from "@/src/components/account/OverviewTab";
import SecurityTab from "@/src/components/account/SecurityTab";
import AppButton from "@/src/components/ui/AppButton";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import CardSurface from "@/src/components/ui/CardSurface";
import LoadingState, { LoadingSection } from "@/src/components/ui/LoadingState";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import Colors from "@/src/constants/Colors";
import { BRAND, onTint, radius, shadow } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import { useAuth } from "@/src/context/AuthContext";
import { useProfile } from "@/src/queries/account";
import { errorMessage } from "@/src/utils/showError";

type AccountTab = "overview" | "security" | "danger";

const ACCOUNT_TABS: Array<{
  key: AccountTab;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
}> = [
  { key: "overview", label: "Overview", icon: "person-circle-outline" },
  { key: "security", label: "Security", icon: "shield-checkmark-outline" },
  { key: "danger", label: "Account", icon: "trash-outline" },
];

export default function AccountProfileScreen() {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const { session, isAuthenticated, isAuthReady } = useAuth();
  const profileQuery = useProfile();
  const profile = profileQuery.data;
  const [activeTab, setActiveTab] = useState<AccountTab>("overview");
  const [nameDraft, setNameDraft] = useState<string | null>(null);

  const displayName = (nameDraft ?? profile?.name ?? session?.name ?? "").trim() || "Account";
  const isGoogle = profile?.authProvider === "google";
  const providerLabel = isGoogle ? "Google" : "Email & Password";

  if (!isAuthReady) {
    return <LoadingState layout="profile" label="Loading profile" />;
  }

  if (!isAuthenticated) {
    return <AuthRequiredState message="Sign in to manage your profile and security settings." />;
  }

  return (
    <ScreenContainer style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero header — mirrors the web Account Center hero */}
        <CardSurface style={styles.heroShell} padding={0} radius={26}>
          <LinearGradient colors={["#0a0f29", "#141b42", "#283373"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroAvatarWrap}>
                <Text style={styles.heroAvatarText}>{displayName.charAt(0).toUpperCase() || "A"}</Text>
                <View style={styles.heroActiveDot} />
              </View>
              <View style={styles.heroIdentity}>
                <Text style={styles.heroEyebrow}>YOUR ACCOUNT CENTER</Text>
                <Text style={styles.heroName} numberOfLines={1}>
                  {displayName}
                </Text>
                <Text style={styles.heroEmail} numberOfLines={1}>
                  {profile?.email || session?.email || ""}
                </Text>
              </View>
            </View>
            <View style={styles.heroBadges}>
              <View style={styles.heroBadge}>
                <Ionicons name="checkmark-circle" size={13} color={BRAND.lime} />
                <Text style={[styles.heroBadgeText, { color: BRAND.lime }]}>Active</Text>
              </View>
              <View style={styles.heroBadge}>
                <Ionicons name="shield-checkmark-outline" size={13} color="rgba(255,255,255,0.85)" />
                <Text style={styles.heroBadgeText}>{providerLabel}</Text>
              </View>
              <View style={styles.heroBadge}>
                <Ionicons name="id-card-outline" size={13} color="rgba(255,255,255,0.85)" />
                <Text style={[styles.heroBadgeText, styles.heroBadgeCapitalize]}>
                  {profile?.role || session?.role || "user"}
                </Text>
              </View>
              {profile?.mfaEnabled ? (
                <View style={styles.heroBadge}>
                  <Ionicons name="key-outline" size={13} color={BRAND.lime} />
                  <Text style={[styles.heroBadgeText, { color: BRAND.lime }]}>MFA</Text>
                </View>
              ) : null}
            </View>
          </LinearGradient>
        </CardSurface>

        {/* Segmented section control */}
        <View
          style={[
            styles.segmentBar,
            {
              backgroundColor: isDark ? "rgba(255,255,255,0.05)" : "rgba(10,15,41,0.045)",
              borderColor: colors.border,
            },
          ]}
        >
          {ACCOUNT_TABS.map((tab) => {
            const selected = activeTab === tab.key;
            const danger = tab.key === "danger";
            const activeBg = danger ? "#dc2626" : colors.tint;
            const activeFg = danger ? "#ffffff" : onTint(isDark);
            return (
              <Pressable
                key={tab.key}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.segment,
                  selected ? { backgroundColor: activeBg } : null,
                  selected ? shadow(isDark).sm : null,
                ]}
              >
                <Ionicons name={tab.icon} size={15} color={selected ? activeFg : colors.notification} />
                <Text style={[styles.segmentText, { color: selected ? activeFg : colors.notification }]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {profileQuery.isLoadingError ? (
          <CardSurface style={styles.sectionCard}>
            <Text style={[styles.errorText, { color: "#ef4444" }]}>{errorMessage(profileQuery.error)}</Text>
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
              <SecurityTab isGoogle={isGoogle} />
            </View>
            <View style={activeTab === "danger" ? styles.tab : styles.hidden}>
              <DeactivateTab isGoogle={isGoogle} />
            </View>
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    alignItems: "center",
  },
  scroll: {
    width: "92%",
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingBottom: 24,
    gap: 12,
  },
  heroShell: {
    overflow: "hidden",
  },
  hero: {
    padding: 20,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  heroAvatarWrap: {
    width: 66,
    height: 66,
    borderRadius: 20,
    backgroundColor: "rgba(215,255,69,0.16)",
    borderWidth: 1,
    borderColor: "rgba(215,255,69,0.30)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroAvatarText: {
    fontSize: 28,
    fontWeight: "900",
    color: "#ecfccb",
  },
  heroActiveDot: {
    position: "absolute",
    right: -3,
    bottom: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: "#141b42",
    backgroundColor: BRAND.lime,
  },
  heroIdentity: {
    flex: 1,
    minWidth: 0,
  },
  heroEyebrow: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
    color: "rgba(215,255,69,0.85)",
  },
  heroName: {
    marginTop: 4,
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: -0.5,
    color: "#ffffff",
  },
  heroEmail: {
    marginTop: 3,
    fontSize: 13,
    color: "rgba(255,255,255,0.72)",
  },
  heroBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginTop: 15,
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    backgroundColor: "rgba(255,255,255,0.10)",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "rgba(255,255,255,0.85)",
  },
  heroBadgeCapitalize: {
    textTransform: "capitalize",
  },
  segmentBar: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: radius.sm,
    paddingVertical: 9,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  sectionCard: {
    gap: 10,
  },
  errorText: {
    marginTop: 8,
    fontSize: 12.5,
    fontWeight: "700",
    lineHeight: 17,
  },
  tab: {
    gap: 12,
  },
  hidden: {
    display: "none",
  },
});

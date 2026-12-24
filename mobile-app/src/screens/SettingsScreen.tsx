import React from "react";
import { router } from "expo-router";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import AppButton from "@/src/components/ui/AppButton";
import Initials from "@/src/components/ui/Initials";
import ListRow from "@/src/components/ui/ListRow";
import LoadingState from "@/src/components/ui/LoadingState";
import ScreenHeader from "@/src/components/nav/ScreenHeader";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import SwitchRow from "@/src/components/ui/SwitchRow";
import { Text } from "@/src/components/ui/Text";
import { LEGAL_URLS, SUPPORT_EMAIL } from "@/src/constants/legal";
import { radius, spacing, typography } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import { useAuth } from "@/src/context/AuthContext";
import { useColors } from "@/src/utils/useColors";

const tools = [
  { title: "Compare", icon: "swap-horizontal-outline", href: "/account/compare" },
  { title: "Watchlists", icon: "bookmark-outline", href: "/account/watchlists" },
  { title: "Recruitment", icon: "briefcase-outline", href: "/account/recruitment" },
] as const;

const support: Array<{ title: string; hint?: string; open: () => unknown }> = [
  { title: "Help center", open: () => router.push("/account/help") },
  {
    title: "Contact support",
    hint: `Emails ${SUPPORT_EMAIL}`,
    open: () => Linking.openURL(`mailto:${SUPPORT_EMAIL}`),
  },
  ...[
    { title: "Privacy", url: LEGAL_URLS.privacy },
    { title: "Terms", url: LEGAL_URLS.terms },
    { title: "Cookies", url: LEGAL_URLS.cookies },
    { title: "Impressum", url: LEGAL_URLS.impressum },
  ].map(({ title, url }) => ({
    title,
    hint: "Opens in your browser",
    open: () => WebBrowser.openBrowserAsync(url),
  })),
];

const openLogin = () => router.push({ pathname: "/login", params: { callbackUrl: "/(tabs)/account" } } as never);

export default function SettingsScreen() {
  const { isDark, setIsDark } = React.useContext(AppContext);
  const { session, isAuthenticated, isAuthReady, logout } = useAuth();
  const colors = useColors();

  if (!isAuthReady) {
    return <LoadingState withTopInset layout="profile" label="Loading settings" />;
  }

  return (
    <ScreenContainer edgeToEdge>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="More" />

        <View style={styles.tiles}>
          {tools.map(({ title, icon, href }) => (
            <Pressable
              key={href}
              accessibilityRole="button"
              accessibilityLabel={title}
              onPress={() => router.push(href)}
              style={({ pressed }) => [styles.tile, { backgroundColor: colors.tile }, pressed && styles.pressed]}
            >
              <Ionicons name={icon} size={25} color={colors.tint} />
              <Text numberOfLines={1} style={[styles.tileText, { color: colors.text }]}>{title}</Text>
            </Pressable>
          ))}
        </View>

        <View>
          <ListRow
            accessibilityHint={isAuthenticated ? "Opens your account" : "Opens the sign-in screen"}
            onPress={() => (isAuthenticated ? router.push("/account/profile") : openLogin())}
          >
            <Initials />
            <View style={styles.grow}>
              <Text numberOfLines={1} style={[typography.rowTitle, { color: colors.text }]}>
                {isAuthenticated ? session?.name?.trim() || "Scout" : "Not signed in"}
              </Text>
              <Text style={[typography.small, { color: colors.notification }]}>
                {isAuthenticated ? "My account" : "Sign in to use every tool"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.notification} />
          </ListRow>
          <SwitchRow title="Dark mode" value={isDark} onValueChange={setIsDark} />
        </View>

        <View>
          <Text accessibilityRole="header" style={[typography.h2, { color: colors.text }]}>Support</Text>
          {support.map(({ title, hint, open }, index) => (
            <ListRow key={title} thin last={index === support.length - 1} accessibilityHint={hint} onPress={() => void open()}>
              <Text style={[typography.rowTitle, styles.grow, { color: colors.text }]}>{title}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.notification} />
            </ListRow>
          ))}
        </View>

        {isAuthenticated ? (
          <AppButton label="Logout" variant="danger" onPress={logout} />
        ) : (
          <AppButton label="Sign in" onPress={openLogin} />
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 22, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  tiles: { flexDirection: "row", gap: 10 },
  tile: { flex: 1, minHeight: 98, alignItems: "center", justifyContent: "center", gap: 10, borderRadius: radius.lg },
  tileText: { fontSize: 13, fontWeight: "600" },
  grow: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.7 },
});

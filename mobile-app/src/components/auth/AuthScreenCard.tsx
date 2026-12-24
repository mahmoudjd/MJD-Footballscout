import React, { PropsWithChildren, ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, router, type Href } from "expo-router";
import Brand from "@/src/components/ui/Brand";
import IconButton from "@/src/components/ui/IconButton";
import PageHeader from "@/src/components/ui/PageHeader";
import { Text } from "@/src/components/ui/Text";
import { spacing } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

type Props = PropsWithChildren<{
  title: string;
  subtitle?: string;
  error?: string;
  /** The buttons below the fields. */
  actions?: ReactNode;
  footer?: { text: string; link: string; href: Href };
}>;

/** The frame of every sign-in screen. */
export default function AuthScreenCard({ title, subtitle, error, actions, footer, children }: Props) {
  const colors = useColors();

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.back}>
            {router.canGoBack() ? (
              <IconButton icon="chevron-back" accessibilityLabel="Go back" onPress={() => router.back()} />
            ) : null}
          </View>
          <Brand />
          <View style={styles.title}>
            <PageHeader title={title} />
            {subtitle ? <Text style={[styles.text, { color: colors.notification }]}>{subtitle}</Text> : null}
          </View>
          {children}
          {error ? (
            <Text accessibilityLiveRegion="polite" style={[styles.text, { color: colors.danger }]}>{error}</Text>
          ) : null}
          {actions}
          {footer ? (
            <Text style={[styles.text, styles.footer, { color: colors.notification }]}>
              {footer.text}{" "}
              <Link href={footer.href} style={[styles.link, { color: colors.tint }]}>{footer.link}</Link>
            </Text>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    flexGrow: 1,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  back: { height: 44, marginLeft: -12 },
  title: { gap: 6 },
  text: { fontSize: 15, lineHeight: 21 },
  footer: { textAlign: "center", paddingVertical: spacing.sm },
  link: { fontWeight: "600" },
});

import React, { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import AccountField from "@/src/components/account/AccountField";
import SectionIntro from "@/src/components/account/SectionIntro";
import AppButton from "@/src/components/ui/AppButton";
import CardSurface from "@/src/components/ui/CardSurface";
import { useDeleteAccount } from "@/src/queries/account";
import { errorMessage } from "@/src/utils/showError";
import { useColors } from "@/src/utils/useColors";

export default function DeleteAccountTab({ managedBy }: { managedBy?: string }) {
  const colors = useColors();
  const deletion = useDeleteAccount();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const confirm = () => {
    if (!managedBy && !password) {
      setError("Enter your current password before deleting your account.");
      return;
    }
    setError("");
    Alert.alert(
      "Delete your account?",
      "Your account and all of your data will be permanently deleted. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            deletion.mutate(
              { password: password || undefined },
              { onError: (cause) => setError(errorMessage(cause)) },
            ),
        },
      ],
    );
  };

  return (
    <>
      <CardSurface style={styles.sectionCard}>
        <SectionIntro
          title="Delete account"
          subtitle="Permanently delete your account and everything in it."
        />

        {!managedBy ? (
          <AccountField
            label="Current password"
            value={password}
            onChangeText={(value) => {
              setError("");
              setPassword(value);
            }}
            placeholder="Confirm with your password"
            secureTextEntry
          />
        ) : null}
        {error ? (
          <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
        ) : null}
        <AppButton
          label="Delete my account"
          variant="danger"
          icon="trash-outline"
          size="md"
          style={styles.sectionButton}
          loading={deletion.isPending}
          disabled={deletion.isPending}
          onPress={confirm}
        />
      </CardSurface>

      <CardSurface style={styles.sectionCard}>
        <SectionIntro title="What gets deleted?" />
        {[
          "Your profile, sign-in data and preferences.",
          "Your watchlists, squads, scouting reports and recruitment data.",
          "You are signed out on every device. This cannot be undone.",
        ].map((line) => (
          <View key={line} style={styles.dangerLine}>
            <Ionicons name="information-circle-outline" size={15} color={colors.notification} />
            <Text style={[styles.toggleSubtitle, styles.dangerLineText, { color: colors.notification }]}>
              {line}
            </Text>
          </View>
        ))}
      </CardSurface>
    </>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    gap: 14,
  },
  sectionButton: {
    marginTop: 14,
  },
  toggleSubtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
  },
  dangerLine: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  dangerLineText: {
    flex: 1,
  },
  errorText: {
    marginTop: 8,
    fontSize: 12.5,
    fontWeight: "700",
    lineHeight: 17,
  },
});

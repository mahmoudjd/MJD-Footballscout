import React, { useContext, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AccountField from "@/src/components/account/AccountField";
import SectionIntro from "@/src/components/account/SectionIntro";
import AppButton from "@/src/components/ui/AppButton";
import CardSurface from "@/src/components/ui/CardSurface";
import Colors from "@/src/constants/Colors";
import { AppContext } from "@/src/context/AppContext";
import { useDeactivateAccount } from "@/src/queries/account";
import { errorMessage } from "@/src/utils/showError";

export default function DeactivateTab({ isGoogle }: { isGoogle: boolean }) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const deactivate = useDeactivateAccount();
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const confirm = () => {
    if (!isGoogle && !password) {
      setError("Enter your current password before deactivating your account.");
      return;
    }
    setError("");
    Alert.alert(
      "Deactivate your account?",
      "You will be signed out immediately. Your account remains stored but cannot be used to sign in.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Deactivate",
          style: "destructive",
          onPress: () =>
            deactivate.mutate(
              { password: password || undefined, reason: reason.trim() || undefined },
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
          icon="trash-outline"
          title="Deactivate Account"
          subtitle="Disable access without deleting your database record."
          danger
        />

        {!isGoogle ? (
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
        <AccountField
          label="Reason (optional)"
          spaced={!isGoogle}
          value={reason}
          onChangeText={setReason}
          placeholder="Tell us why you are leaving"
          maxLength={300}
          multiline
          numberOfLines={3}
          style={styles.textArea}
        />
        {error ? (
          <Text style={[styles.errorText, { color: "#ef4444" }]}>{error}</Text>
        ) : null}
        <AppButton
          label="Deactivate my account"
          variant="danger"
          icon="trash-outline"
          size="md"
          style={styles.sectionButton}
          loading={deactivate.isPending}
          disabled={deactivate.isPending}
          onPress={confirm}
        />
      </CardSurface>

      <CardSurface style={styles.sectionCard}>
        <SectionIntro icon="alert-circle-outline" title="What happens next?" danger />
        {[
          "You are signed out immediately.",
          "Future sign-in attempts are blocked.",
          "Your account remains marked as deactivated in the database.",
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
    gap: 10,
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: "top",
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

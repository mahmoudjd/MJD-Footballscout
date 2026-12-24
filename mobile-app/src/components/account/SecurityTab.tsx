import React, { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import AccountField from "@/src/components/account/AccountField";
import BiometricCard from "@/src/components/account/BiometricCard";
import SectionIntro from "@/src/components/account/SectionIntro";
import AppButton from "@/src/components/ui/AppButton";
import CardSurface from "@/src/components/ui/CardSurface";
import { radius } from "@/src/constants/Theme";
import { useAuth } from "@/src/context/AuthContext";
import { useChangePassword } from "@/src/queries/account";
import { canUseBiometrics } from "@/src/utils/authSessionStorage";
import { errorMessage } from "@/src/utils/showError";
import { useColors } from "@/src/utils/useColors";

function getPasswordScore(password: string) {
  return (
    Number(password.length >= 8) +
    Number(/[a-z]/.test(password) && /[A-Z]/.test(password)) +
    Number(/[0-9!@#$%^&*(),.?":{}|<>]/.test(password))
  );
}

export default function SecurityTab({ managedBy }: { managedBy?: string }) {
  const colors = useColors();
  const { logout } = useAuth();
  const change = useChangePassword();
  const [hasBiometrics] = useState(canUseBiometrics);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const score = getPasswordScore(newPassword);
  const strengthLabel = !newPassword
    ? "Enter a new password"
    : score === 3
      ? "Strong"
      : score === 2
        ? "Good"
        : "Needs more strength";

  const submit = () => {
    if (!currentPassword) return setError("Enter your current password to continue.");
    if (newPassword.length < 8) return setError("Use at least 8 characters for your new password.");
    if (newPassword !== confirmPassword) return setError("New passwords do not match.");
    setError("");
    change.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () =>
          Alert.alert("Password changed", "Please sign in again with your new password.", [
            { text: "OK", onPress: logout },
          ]),
        onError: (cause) => setError(errorMessage(cause)),
      },
    );
  };

  return (
    <>
      {hasBiometrics ? <BiometricCard /> : null}

      <CardSurface style={styles.sectionCard}>
        <SectionIntro
          title="Password"
          subtitle="A password change signs out every active session."
        />

        {managedBy ? (
          <Text style={[styles.mutedBox, { color: colors.notification, backgroundColor: colors.surfaceSoft }]}>
            Your password is managed by {managedBy}. Open your {managedBy} Account settings to update it — your
            MJD profile stays connected automatically.
          </Text>
        ) : (
          <>
            <AccountField
              label="Current password"
              value={currentPassword}
              onChangeText={(value) => {
                setError("");
                setCurrentPassword(value);
              }}
              placeholder="Enter your current password"
              secureTextEntry
              autoComplete="current-password"
            />
            <AccountField
              label="New password"
              spaced
              value={newPassword}
              onChangeText={(value) => {
                setError("");
                setNewPassword(value);
              }}
              placeholder="Create a strong password"
              secureTextEntry
              autoComplete="new-password"
            />
            <View style={styles.strengthRow}>
              {[1, 2, 3].map((step) => (
                <View
                  key={step}
                  style={[
                    styles.strengthBar,
                    {
                      backgroundColor:
                        score >= step
                          ? colors.tint
                          : colors.surfaceSoft,
                    },
                  ]}
                />
              ))}
            </View>
            <Text style={[styles.fieldHint, { color: colors.notification }]}>
              Password strength: <Text style={{ fontWeight: "600", color: colors.text }}>{strengthLabel}</Text>
            </Text>
            <AccountField
              label="Confirm new password"
              spaced
              value={confirmPassword}
              onChangeText={(value) => {
                setError("");
                setConfirmPassword(value);
              }}
              placeholder="Repeat your new password"
              secureTextEntry
              autoComplete="new-password"
            />
            {error ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
            ) : null}
            <AppButton
              label="Change password & sign out"
              icon="key-outline"
              size="md"
              style={styles.sectionButton}
              loading={change.isPending}
              disabled={change.isPending}
              onPress={submit}
            />
          </>
        )}
      </CardSurface>

      <CardSurface style={styles.sectionCard}>
        <SectionIntro title="Security checklist" />
        {[
          { title: "Unique password", body: "Do not reuse a password from another account." },
          { title: "Sessions reset", body: "A password change signs out every active session." },
          { title: "Private credentials", body: "MJD Football Scout never asks for your password by email." },
        ].map((point) => (
          <View
            key={point.title}
            style={styles.checkRow}
          >
            <Ionicons name="checkmark-circle" size={17} color={colors.tint} />
            <View style={styles.factText}>
              <Text style={[styles.toggleTitle, { color: colors.text }]}>{point.title}</Text>
              <Text style={[styles.toggleSubtitle, { color: colors.notification }]}>{point.body}</Text>
            </View>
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
  fieldHint: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 16,
  },
  sectionButton: {
    marginTop: 14,
  },
  factText: {
    flex: 1,
    minWidth: 0,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: "600",
  },
  toggleSubtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
  },
  mutedBox: {
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 12.5,
    lineHeight: 18,
  },
  strengthRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 10,
  },
  strengthBar: {
    flex: 1,
    height: 6,
    borderRadius: radius.pill,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  errorText: {
    marginTop: 8,
    fontSize: 12.5,
    fontWeight: "700",
    lineHeight: 17,
  },
});

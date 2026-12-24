import React, { useContext, useState } from "react";
import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import AccountField from "@/src/components/account/AccountField";
import SectionIntro from "@/src/components/account/SectionIntro";
import AppButton from "@/src/components/ui/AppButton";
import CardSurface from "@/src/components/ui/CardSurface";
import QrCode from "@/src/components/ui/QrCode";
import Colors from "@/src/constants/Colors";
import { radius } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import type { AccountProfile, MfaSetupResponse } from "@/src/data/Types";
import { useMfaMutations } from "@/src/queries/account";
import { errorMessage } from "@/src/utils/showError";

export default function MfaCard({ profile }: { profile: AccountProfile }) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const mutations = useMfaMutations();
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<MfaSetupResponse | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const isBusy =
    mutations.setup.isPending || mutations.enable.isPending || mutations.disable.isPending;
  const onError = (cause: unknown) => setError(errorMessage(cause));

  const startSetup = () => {
    setError("");
    mutations.setup.mutate(password || undefined, {
      onSuccess: (response) => {
        setSetup(response);
        setCode("");
      },
      onError,
    });
  };

  const enableMfa = () => {
    setError("");
    mutations.enable.mutate(code, {
      onSuccess: (response) => {
        setRecoveryCodes(response.recoveryCodes);
        setSetup(null);
        setCode("");
        setPassword("");
        Alert.alert("Success", "Multi-factor authentication enabled.");
      },
      onError,
    });
  };

  const disableMfa = () => {
    setError("");
    mutations.disable.mutate(
      { code, password: password || undefined },
      {
        onSuccess: () => {
          setCode("");
          setPassword("");
          Alert.alert("Success", "Multi-factor authentication disabled.");
        },
        onError,
      },
    );
  };

  return (
    <CardSurface style={styles.sectionCard}>
      <SectionIntro
        icon="phone-portrait-outline"
        title="Multi-Factor Authentication"
        subtitle="Add an authenticator app as a second sign-in step."
      />

      {profile.authProvider === "google" ? (
        <Text style={[styles.mutedBox, { color: colors.notification, backgroundColor: colors.surfaceSoft }]}>
          Two-step verification is managed in your Google Account. Your MJD sign-in inherits that
          protection.
        </Text>
      ) : recoveryCodes.length > 0 ? (
        <View style={[styles.recoveryBox, { borderColor: colors.tint }]}>
          <Text style={[styles.toggleTitle, { color: colors.text }]}>Save your recovery codes now</Text>
          <Text style={[styles.toggleSubtitle, { color: colors.notification }]}>
            Each code works once. They will not be shown again — copy them somewhere safe.
          </Text>
          <View style={styles.recoveryGrid}>
            {recoveryCodes.map((recoveryCode) => (
              <Text
                key={recoveryCode}
                selectable
                style={[styles.recoveryCode, { color: colors.text, backgroundColor: colors.surfaceSoft }]}
              >
                {recoveryCode}
              </Text>
            ))}
          </View>
          <AppButton
            label="Done — codes saved"
            variant="ghost"
            size="md"
            onPress={() => setRecoveryCodes([])}
          />
        </View>
      ) : profile.mfaEnabled ? (
        <>
          <Text style={[styles.mutedBox, { color: colors.notification, backgroundColor: colors.surfaceSoft }]}>
            MFA is active. Your authenticator app or a recovery code is required at sign-in.
          </Text>
          <AccountField
            label="Authentication or recovery code"
            value={code}
            onChangeText={(value) => {
              setError("");
              setCode(value);
            }}
            placeholder="123456 or ABCDE-FGHIJ"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <AccountField
            label="Current password"
            spaced
            value={password}
            onChangeText={setPassword}
            placeholder="Confirm your password"
            secureTextEntry
          />
          <AppButton
            label="Disable MFA"
            variant="danger"
            icon="close-circle-outline"
            size="md"
            style={styles.sectionButton}
            loading={isBusy}
            disabled={isBusy || !code}
            onPress={disableMfa}
          />
        </>
      ) : setup ? (
        <>
          <View style={[styles.recoveryBox, { borderColor: colors.border }]}>
            <Text style={[styles.toggleTitle, { color: colors.text }]}>
              Scan this QR code with your authenticator app
            </Text>
            <QrCode value={setup.otpAuthUrl} size={190} />
            <AppButton
              label="Open in authenticator app"
              variant="ghost"
              icon="open-outline"
              size="sm"
              onPress={() => {
                Linking.openURL(setup.otpAuthUrl).catch(() => {
                  Alert.alert(
                    "No authenticator found",
                    "Install a TOTP app such as Google Authenticator, then scan the QR code or enter the setup key manually.",
                  );
                });
              }}
            />
            <Text style={[styles.toggleSubtitle, { color: colors.notification }]}>
              On this device? Tap the button above — or enter the setup key manually:
            </Text>
            <Text
              selectable
              style={[styles.secretCode, { color: colors.text, backgroundColor: colors.surfaceSoft }]}
            >
              {setup.secret}
            </Text>
            <Text style={[styles.toggleSubtitle, { color: colors.notification }]}>
              Works with Google Authenticator, 1Password, Authy and other TOTP apps.
            </Text>
          </View>
          <AccountField
            label="6-digit authentication code"
            spaced
            value={code}
            onChangeText={(value) => {
              setError("");
              setCode(value.replace(/[^0-9]/g, ""));
            }}
            placeholder="123456"
            keyboardType="number-pad"
            maxLength={6}
          />
          <AppButton
            label="Verify & enable MFA"
            icon="checkmark-circle-outline"
            size="md"
            style={styles.sectionButton}
            loading={isBusy}
            disabled={isBusy || code.length !== 6}
            onPress={enableMfa}
          />
        </>
      ) : (
        <>
          <Text style={[styles.mutedBox, { color: colors.notification, backgroundColor: colors.surfaceSoft }]}>
            MFA is not enabled. Use any TOTP-compatible app such as Google Authenticator, 1Password or
            Authy.
          </Text>
          <AccountField
            label="Current password"
            value={password}
            onChangeText={(value) => {
              setError("");
              setPassword(value);
            }}
            placeholder="Confirm your password"
            secureTextEntry
          />
          <AppButton
            label="Set up authenticator"
            icon="qr-code-outline"
            size="md"
            style={styles.sectionButton}
            loading={isBusy}
            disabled={isBusy || !password}
            onPress={startSetup}
          />
        </>
      )}
      {error ? <Text style={[styles.errorText, { color: "#ef4444" }]}>{error}</Text> : null}
    </CardSurface>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    gap: 10,
  },
  sectionButton: {
    marginTop: 14,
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
  mutedBox: {
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 12.5,
    lineHeight: 18,
  },
  recoveryBox: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    padding: 12,
    gap: 8,
  },
  recoveryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  recoveryCode: {
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  secretCode: {
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 1,
  },
  errorText: {
    marginTop: 8,
    fontSize: 12.5,
    fontWeight: "700",
    lineHeight: 17,
  },
});

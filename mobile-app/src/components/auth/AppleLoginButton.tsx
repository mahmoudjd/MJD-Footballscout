import React from "react";
import { Platform, StyleSheet, useColorScheme } from "react-native";
import * as Apple from "expo-apple-authentication";
import { radius } from "@/src/constants/Theme";
import { useAuth } from "@/src/context/AuthContext";

type Props = {
  onStart: () => void;
  onSuccess: () => void;
  onError: (message: string) => void;
};

/** Apple's own button, as its guidelines require. Only iOS offers this sign-in. */
export default function AppleLoginButton({ onStart, onSuccess, onError }: Props) {
  const { isAuthLoading, loginWithApple } = useAuth();
  const isDark = useColorScheme() === "dark";
  if (Platform.OS !== "ios") return null;

  const signIn = async () => {
    if (isAuthLoading) return;
    onStart();
    try {
      const { identityToken, authorizationCode, fullName } = await Apple.signInAsync({
        requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL],
      });
      if (!identityToken) throw new Error("Apple sign-in failed. Please try again.");
      await loginWithApple({
        idToken: identityToken,
        authorizationCode: authorizationCode ?? undefined,
        name: [fullName?.givenName, fullName?.familyName].filter(Boolean).join(" ").slice(0, 80) || undefined,
      });
      onSuccess();
    } catch (error) {
      if ((error as { code?: string }).code === "ERR_REQUEST_CANCELED") return;
      onError(error instanceof Error ? error.message : "Apple sign-in failed. Please try again.");
    }
  };

  return (
    <Apple.AppleAuthenticationButton
      buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={isDark ? Apple.AppleAuthenticationButtonStyle.WHITE : Apple.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={radius.md}
      style={styles.button}
      onPress={() => void signIn()}
    />
  );
}

const styles = StyleSheet.create({ button: { width: "100%", height: 48 } });

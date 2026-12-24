import LoadingState from "@/src/components/ui/LoadingState";
import React from "react";
import { Link, router, useLocalSearchParams } from "expo-router";
import { Alert, StyleSheet } from "react-native";
import { useAuth } from "@/src/context/AuthContext";
import { getGoogleLoginConfigurationError, isGoogleLoginConfigured, requestGoogleIdToken } from "@/src/utils/googleAuth";
import { ApiError } from "@/src/api/client";
import AccountField from "@/src/components/account/AccountField";
import AppleLoginButton from "@/src/components/auth/AppleLoginButton";
import AuthScreenCard from "@/src/components/auth/AuthScreenCard";
import AppButton from "@/src/components/ui/AppButton";
import { typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

function resolveCallbackUrl(rawValue: unknown) {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  return typeof value === "string" && value.trim().startsWith("/") ? value.trim() : "/";
}

export default function LoginScreen() {
  const { isAuthLoading, isAuthReady, isAuthenticated, login, loginWithGoogleIdToken } = useAuth();
  const { callbackUrl } = useLocalSearchParams<{ callbackUrl?: string | string[] }>();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [mfaChallengeToken, setMfaChallengeToken] = React.useState("");
  const [mfaCode, setMfaCode] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState("");
  const colors = useColors();
  const callback = React.useMemo(() => resolveCallbackUrl(callbackUrl), [callbackUrl]);

  React.useEffect(() => {
    if (isAuthenticated) router.replace(callback as never);
  }, [isAuthenticated, callback]);

  const resetMfa = () => {
    setMfaChallengeToken("");
    setMfaCode("");
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setErrorMessage("Enter your email address and password.");
      return;
    }
    if (mfaChallengeToken && mfaCode.trim().length < 6) {
      setErrorMessage("Enter the 6-digit code or a recovery code.");
      return;
    }
    try {
      setErrorMessage("");
      const result = await login({
        email: email.trim(),
        password: password.trim(),
        ...(mfaChallengeToken ? { mfaChallengeToken, mfaCode: mfaCode.trim() } : {}),
      });
      if (result.mfaChallengeToken) {
        setMfaChallengeToken(result.mfaChallengeToken);
        return;
      }
      router.replace(callback as never);
    } catch (error) {
      const code = error instanceof ApiError ? (error.details as { code?: string } | null)?.code : undefined;
      if (code === "MFA_CHALLENGE_INVALID") {
        // The challenge expires after 5 minutes: only a fresh password step issues a new one.
        resetMfa();
        setErrorMessage("Your sign-in attempt expired. Please sign in again.");
        return;
      }
      if (code === "EMAIL_NOT_VERIFIED") {
        router.replace({ pathname: "/verify-email", params: { email: email.trim() } } as never);
        return;
      }
      setErrorMessage(error instanceof Error ? error.message : "Sign-in failed. Please try again.");
    }
  };

  const handleGoogleLogin = async () => {
    if (!isGoogleLoginConfigured()) {
      Alert.alert("Google login not configured", getGoogleLoginConfigurationError() || "Add the Google client IDs to mobile-app/.env and restart Expo.");
      return;
    }
    try {
      setErrorMessage("");
      const idToken = await requestGoogleIdToken();
      await loginWithGoogleIdToken(idToken);
      router.replace(callback as never);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Google sign-in failed. Please try again.");
    }
  };

  if (!isAuthReady) {
    return <LoadingState layout="auth" label="Loading account" rows={2} withTopInset />;
  }

  return (
    <AuthScreenCard
      title={mfaChallengeToken ? "Verify it's you" : "Welcome back"}
      subtitle={mfaChallengeToken ? "Enter the 6-digit code from your authenticator app or a recovery code." : undefined}
      error={errorMessage}
      footer={{ text: "New here?", link: "Create account", href: { pathname: "/signup", params: { callbackUrl: callback } } }}
      actions={
        <>
          <AppButton label={mfaChallengeToken ? "Verify & sign in" : "Sign in"} loading={isAuthLoading} onPress={handleLogin} />
          {mfaChallengeToken ? (
            <AppButton
              label="Use another account"
              variant="ghost"
              disabled={isAuthLoading}
              onPress={() => { resetMfa(); setErrorMessage(""); }}
            />
          ) : (
            <>
              <AppleLoginButton
                onStart={() => setErrorMessage("")}
                onSuccess={() => router.replace(callback as never)}
                onError={setErrorMessage}
              />
              <AppButton label="Continue with Google" icon="logo-google" variant="ghost" disabled={isAuthLoading} onPress={handleGoogleLogin} />
            </>
          )}
        </>
      }
    >
      {mfaChallengeToken ? (
        <AccountField
          label="Authentication or recovery code"
          value={mfaCode}
          onChangeText={(value) => { setMfaCode(value); setErrorMessage(""); }}
          onSubmitEditing={handleLogin}
          placeholder="123456 or ABCDE-FGHIJ"
          autoFocus
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
        />
      ) : (
        <>
          <AccountField
            label="Email"
            accessibilityLabel="Email address"
            value={email}
            onChangeText={(value) => { setEmail(value); setErrorMessage(""); }}
            placeholder="name@club.com"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            keyboardType="email-address"
          />
          <AccountField
            label="Password"
            value={password}
            onChangeText={(value) => { setPassword(value); setErrorMessage(""); }}
            placeholder="Enter your password"
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            secureTextEntry
            onSubmitEditing={handleLogin}
          />
          <Link href="/forgot-password" style={[typography.label, styles.forgot, { color: colors.tint }]}>
            Forgot password?
          </Link>
        </>
      )}
    </AuthScreenCard>
  );
}

const styles = StyleSheet.create({ forgot: { alignSelf: "flex-end", paddingVertical: 10 } });

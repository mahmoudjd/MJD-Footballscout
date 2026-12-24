import LoadingState from "@/src/components/ui/LoadingState";
import React from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Alert } from "react-native";
import { useAuth } from "@/src/context/AuthContext";
import { getGoogleLoginConfigurationError, isGoogleLoginConfigured, requestGoogleIdToken } from "@/src/utils/googleAuth";
import AccountField from "@/src/components/account/AccountField";
import AppleLoginButton from "@/src/components/auth/AppleLoginButton";
import AuthScreenCard from "@/src/components/auth/AuthScreenCard";
import AppButton from "@/src/components/ui/AppButton";

function resolveCallbackUrl(rawValue: unknown) {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  return typeof value === "string" && value.trim().startsWith("/") ? value.trim() : "/";
}

export default function SignupScreen() {
  const { isAuthLoading, isAuthReady, isAuthenticated, register, loginWithGoogleIdToken } = useAuth();
  const { callbackUrl } = useLocalSearchParams<{ callbackUrl?: string | string[] }>();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState("");
  const callback = React.useMemo(() => resolveCallbackUrl(callbackUrl), [callbackUrl]);

  React.useEffect(() => {
    if (isAuthenticated) router.replace(callback as never);
  }, [isAuthenticated, callback]);

  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      setErrorMessage("Enter your name, email address and password.");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Use at least 8 characters for your password.");
      return;
    }
    try {
      setErrorMessage("");
      await register({ name: name.trim(), email: email.trim(), password: password.trim() });
      // Account created but not verified — send them to verify their email,
      // not into the app. They can't sign in until they do.
      router.replace({ pathname: "/verify-email", params: { email: email.trim(), sent: "1" } } as never);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Account creation failed. Please try again.");
    }
  };

  const handleGoogleSignup = async () => {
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
      setErrorMessage(error instanceof Error ? error.message : "Google sign-up failed. Please try again.");
    }
  };

  if (!isAuthReady) {
    return <LoadingState layout="auth" label="Loading account" rows={3} withTopInset />;
  }

  return (
    <AuthScreenCard
      title="Create account"
      error={errorMessage}
      footer={{ text: "Already registered?", link: "Sign in", href: { pathname: "/login", params: { callbackUrl: callback } } }}
      actions={
        <>
          <AppButton label="Create account" loading={isAuthLoading} onPress={handleSignup} />
          <AppleLoginButton
            onStart={() => setErrorMessage("")}
            onSuccess={() => router.replace(callback as never)}
            onError={setErrorMessage}
          />
          <AppButton label="Continue with Google" icon="logo-google" variant="ghost" disabled={isAuthLoading} onPress={handleGoogleSignup} />
        </>
      }
    >
      <AccountField
        label="Full name"
        value={name}
        onChangeText={(value) => { setName(value); setErrorMessage(""); }}
        placeholder="Alex Morgan"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
      />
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
        placeholder="At least 8 characters"
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        secureTextEntry
      />
    </AuthScreenCard>
  );
}

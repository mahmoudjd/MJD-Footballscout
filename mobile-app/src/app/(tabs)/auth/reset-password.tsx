import React from "react";
import { router, useLocalSearchParams } from "expo-router";
import { resetPassword } from "@/src/api/auth";
import AccountField from "@/src/components/account/AccountField";
import AuthScreenCard from "@/src/components/auth/AuthScreenCard";
import AppButton from "@/src/components/ui/AppButton";

function resolveToken(rawValue: unknown) {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  return typeof value === "string" ? value.trim() : "";
}

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const [token, setToken] = React.useState(() => resolveToken(params.token));
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [done, setDone] = React.useState(false);

  const handleSubmit = async () => {
    if (!token.trim()) {
      setErrorMessage("Paste the reset code from your email to continue.");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Use at least 8 characters for your new password.");
      return;
    }
    if (password !== confirm) {
      setErrorMessage("Both passwords must match.");
      return;
    }
    try {
      setErrorMessage("");
      setLoading(true);
      await resetPassword({ token: token.trim(), newPassword: password });
      setDone(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "This reset link is invalid or has expired.");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthScreenCard
        title="Password updated"
        subtitle="Your password has been changed. Sign in with your new credentials to continue."
        footer={{ text: "Need help?", link: "Request a new link", href: "/forgot-password" }}
        actions={<AppButton label="Go to sign in" onPress={() => router.replace("/login")} />}
      />
    );
  }

  return (
    <AuthScreenCard
      title="Set a new password"
      subtitle="Choose a strong password. Your reset code was emailed to you and expires after 60 minutes."
      error={errorMessage}
      footer={{ text: "Back to", link: "Sign in", href: "/login" }}
      actions={<AppButton label="Update password" loading={loading} onPress={handleSubmit} />}
    >
      {!resolveToken(params.token) ? (
        <AccountField
          label="Reset code"
          value={token}
          onChangeText={(value) => { setToken(value); setErrorMessage(""); }}
          placeholder="Paste the code from your email"
          autoCapitalize="none"
          autoCorrect={false}
        />
      ) : null}
      <AccountField
        label="New password"
        value={password}
        onChangeText={(value) => { setPassword(value); setErrorMessage(""); }}
        placeholder="At least 8 characters"
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        secureTextEntry
      />
      <AccountField
        label="Confirm password"
        value={confirm}
        onChangeText={(value) => { setConfirm(value); setErrorMessage(""); }}
        placeholder="Re-enter your new password"
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        secureTextEntry
        onSubmitEditing={handleSubmit}
        returnKeyType="done"
      />
    </AuthScreenCard>
  );
}

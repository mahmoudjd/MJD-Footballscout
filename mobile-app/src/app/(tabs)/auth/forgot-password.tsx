import React from "react";
import { router } from "expo-router";
import { requestPasswordReset } from "@/src/api/auth";
import AccountField from "@/src/components/account/AccountField";
import AuthScreenCard from "@/src/components/auth/AuthScreenCard";
import AppButton from "@/src/components/ui/AppButton";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState("");
  const [sent, setSent] = React.useState(false);

  const handleSubmit = async () => {
    if (!email.trim()) {
      setErrorMessage("Enter the email address linked to your account.");
      return;
    }
    try {
      setErrorMessage("");
      setLoading(true);
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "We could not send the reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthScreenCard
        title="Reset link sent"
        subtitle={`If an account exists for ${email.trim()}, a password reset link is on its way. It expires in 60 minutes. No email? Check your spam folder or try again in a few minutes.`}
        footer={{ text: "Back to", link: "Sign in", href: "/login" }}
        actions={<AppButton label="Use a different email" variant="ghost" onPress={() => { setSent(false); setEmail(""); }} />}
      />
    );
  }

  return (
    <AuthScreenCard
      title="Forgot password?"
      subtitle="Enter your email and we'll send you a secure link to reset your password."
      error={errorMessage}
      footer={{ text: "Remembered it?", link: "Sign in", href: "/login" }}
      actions={
        <>
          <AppButton label="Send reset link" loading={loading} onPress={handleSubmit} />
          <AppButton label="Already have a reset code?" variant="ghost" onPress={() => router.push("/reset-password")} />
        </>
      }
    >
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
        onSubmitEditing={handleSubmit}
        returnKeyType="send"
      />
    </AuthScreenCard>
  );
}

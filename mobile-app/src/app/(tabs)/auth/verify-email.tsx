import Skeleton from "@/src/components/ui/Skeleton";
import React from "react";
import { router, useLocalSearchParams } from "expo-router";
import { resendVerificationEmail, verifyEmail } from "@/src/api/auth";
import { View } from "react-native";
import AccountField from "@/src/components/account/AccountField";
import AuthScreenCard from "@/src/components/auth/AuthScreenCard";
import AppButton from "@/src/components/ui/AppButton";

function resolveParam(rawValue: unknown) {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
  return typeof value === "string" ? value.trim() : "";
}

type Status = "idle" | "verifying" | "success" | "error";

export default function VerifyEmailScreen() {
  const params = useLocalSearchParams<{ token?: string | string[]; email?: string | string[]; sent?: string | string[] }>();
  const initialToken = resolveParam(params.token);
  const [status, setStatus] = React.useState<Status>(initialToken ? "verifying" : "idle");
  const [message, setMessage] = React.useState("");
  const [email, setEmail] = React.useState(() => resolveParam(params.email));
  const [resending, setResending] = React.useState(false);
  // Arriving straight from signup (sent=1): the backend already emailed a link,
  // so confirm that instead of asking them to request one.
  const [resent, setResent] = React.useState(() => resolveParam(params.sent) === "1");
  React.useEffect(() => {
    if (!initialToken) return;
    let active = true;
    (async () => {
      try {
        const response = await verifyEmail(initialToken);
        if (!active) return;
        setStatus("success");
        setMessage(response.message || "Your email address has been verified.");
      } catch (error) {
        if (!active) return;
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "This verification link is invalid or has expired.");
      }
    })();
    return () => { active = false; };
  }, [initialToken]);

  const handleResend = async () => {
    if (!email.trim()) {
      setMessage("Enter your email address to receive a new verification link.");
      return;
    }
    try {
      setResending(true);
      setMessage("");
      await resendVerificationEmail(email.trim());
      setResent(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We could not send the verification email. Please try again.");
    } finally {
      setResending(false);
    }
  };

  if (status === "verifying") {
    return (
      <AuthScreenCard title="Verifying your email" subtitle="Hang tight while we confirm your verification link.">
        <View accessible accessibilityRole="progressbar" accessibilityLabel="Verifying email">
          <Skeleton height={12} width="85%" />
        </View>
      </AuthScreenCard>
    );
  }

  if (status === "success") {
    return (
      <AuthScreenCard
        title="You're verified"
        subtitle={message}
        actions={<AppButton label="Continue to sign in" onPress={() => router.replace("/login")} />}
      />
    );
  }

  // idle (no token) or error → offer resend
  return (
    <AuthScreenCard
      title={status === "error" ? "Link expired" : "Verify your email"}
      subtitle={
        resent
          ? `A fresh verification link is on its way to ${email.trim()}. Check your inbox and spam folder.`
          : status === "error"
            ? "This verification link is no longer valid. Request a fresh one below and we'll email it right over."
            : "Enter your email address and we'll send you a new verification link."
      }
      error={resent ? "" : message}
      footer={{ text: "Back to", link: "Sign in", href: "/login" }}
      actions={resent ? undefined : <AppButton label="Resend verification email" loading={resending} onPress={handleResend} />}
    >
      {resent ? null : (
        <AccountField
          label="Email"
          accessibilityLabel="Email address"
          value={email}
          onChangeText={(value) => { setEmail(value); setMessage(""); }}
          placeholder="name@club.com"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          keyboardType="email-address"
          onSubmitEditing={handleResend}
          returnKeyType="send"
        />
      )}
    </AuthScreenCard>
  );
}

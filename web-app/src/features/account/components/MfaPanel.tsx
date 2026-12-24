"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  startMfaSetup,
  enableMfa,
  disableMfa,
  type AccountProfile,
  type MfaSetupResponse,
  managedByProvider,
} from "@/features/account/accountApi"
import { FormError } from "@/features/account/components/FormError"
import { QrCode } from "@/features/account/components/QrCode"
import { SectionIntro } from "@/features/account/components/SectionIntro"
import { Button } from "@/components/ui/button"
import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/ui/panel"
import { StatusState } from "@/components/ui/status-state"
import { Text } from "@/components/ui/text"
import { useToast } from "@/lib/hooks/useToast"
import { queryKeys } from "@/lib/react-query/query-keys"

export function MfaPanel({ profile }: { profile?: AccountProfile }) {
  const managedBy = managedByProvider(profile?.authProvider)
  const queryClient = useQueryClient()
  const toast = useToast()
  const [mfaPassword, setMfaPassword] = useState("")
  const [mfaCode, setMfaCode] = useState("")
  const [mfaSetup, setMfaSetup] = useState<MfaSetupResponse | null>(null)
  const [mfaRecoveryCodes, setMfaRecoveryCodes] = useState<string[]>([])
  const [mfaError, setMfaError] = useState("")

  const mfaSetupMutation = useMutation({
    mutationFn: startMfaSetup,
    onSuccess: (setup) => {
      setMfaSetup(setup)
      setMfaCode("")
      setMfaError("")
    },
    onError: (error) => setMfaError(error.message),
  })

  const mfaEnableMutation = useMutation({
    mutationFn: enableMfa,
    onSuccess: async (result) => {
      setMfaRecoveryCodes(result.recoveryCodes)
      setMfaSetup(null)
      setMfaCode("")
      setMfaPassword("")
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.profile })
      toast.success("Multi-factor authentication enabled.")
    },
    onError: (error) => setMfaError(error.message),
  })

  const mfaDisableMutation = useMutation({
    mutationFn: disableMfa,
    onSuccess: async () => {
      setMfaCode("")
      setMfaPassword("")
      setMfaError("")
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.profile })
      toast.success("Multi-factor authentication disabled.")
    },
    onError: (error) => setMfaError(error.message),
  })

  const copyRecoveryCodes = async () => {
    try {
      await navigator.clipboard.writeText(mfaRecoveryCodes.join("\n"))
      toast.success("Recovery codes copied.")
    } catch {
      toast.error("Recovery codes could not be copied. Copy them manually instead.")
    }
  }

  return (
    <Panel className="space-y-5">
      <SectionIntro
        title="Multi-Factor Authentication"
        description="Add an authenticator app as a second sign-in step."
      />
      {managedBy ? (
        <StatusState
          tone="empty"
          title={`MFA Managed by ${managedBy}`}
          description={`Configure two-step verification in your ${managedBy} Account. Your MJD sign-in inherits that protection.`}
        />
      ) : mfaRecoveryCodes.length > 0 ? (
        <div className="space-y-4 rounded-xl border border-lime-300 bg-lime-50 p-4">
          <Text as="p" weight="bold" className="text-emerald-950">
            Save your recovery codes now
          </Text>
          <Text as="p" variant="caption" className="text-stone-500">
            Each code works once. They will not be shown again.
          </Text>
          <div className="grid grid-cols-2 gap-2 font-mono text-sm">
            {mfaRecoveryCodes.map((code) => (
              <code key={code} className="rounded-lg bg-white px-2 py-1.5 text-center">
                {code}
              </code>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void copyRecoveryCodes()}
          >
            Copy Recovery Codes
          </Button>
        </div>
      ) : profile?.mfaEnabled ? (
        <div className="space-y-4">
          <StatusState
            tone="empty"
            title="MFA is active"
            description="Your authenticator app or a recovery code is required at sign-in."
          />
          <FormField label="Authentication or Recovery Code" htmlFor="mfa-disable-code" required>
            <Input
              id="mfa-disable-code"
              autoComplete="one-time-code"
              value={mfaCode}
              onChange={(event) => {
                setMfaError("")
                setMfaCode(event.target.value)
              }}
              placeholder="123456 or ABCDE-FGHIJ…"
            />
          </FormField>
          <FormField label="Current Password" htmlFor="mfa-disable-password" required>
            <Input
              id="mfa-disable-password"
              type="password"
              autoComplete="current-password"
              value={mfaPassword}
              onChange={(event) => setMfaPassword(event.target.value)}
              placeholder="Confirm your password…"
            />
          </FormField>
          <Button
            type="button"
            variant="danger"
            disabled={mfaDisableMutation.isPending || !mfaCode}
            onClick={() =>
              mfaDisableMutation.mutate({
                code: mfaCode,
                password: mfaPassword || undefined,
              })
            }
          >
            {mfaDisableMutation.isPending ? "Disabling…" : "Disable MFA"}
          </Button>
        </div>
      ) : mfaSetup ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <Text as="p" weight="bold">
              Scan this QR code with your authenticator app
            </Text>
            <div className="mt-3">
              <QrCode value={mfaSetup.otpAuthUrl} label="QR code for MFA setup" />
            </div>
            <Text as="p" className="mt-3">
              Can&apos;t scan it? Enter this setup key instead:
            </Text>
            <code className="mt-3 block rounded-xl bg-white p-3 text-sm font-bold tracking-wider break-all">
              {mfaSetup.secret}
            </code>
            <a
              className="mt-3 inline-flex text-sm font-bold text-emerald-800 underline underline-offset-4"
              href={mfaSetup.otpAuthUrl}
            >
              Open Authenticator App
            </a>
          </div>
          <FormField label="6-Digit Authentication Code" htmlFor="mfa-enable-code" required>
            <Input
              id="mfa-enable-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={mfaCode}
              onChange={(event) => {
                setMfaError("")
                setMfaCode(event.target.value)
              }}
              placeholder="123456…"
            />
          </FormField>
          <Button
            type="button"
            disabled={mfaEnableMutation.isPending || mfaCode.length !== 6}
            onClick={() => mfaEnableMutation.mutate(mfaCode)}
          >
            {mfaEnableMutation.isPending ? "Verifying…" : "Verify & Enable MFA"}
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <StatusState
            tone="empty"
            title="MFA is not enabled"
            description="Use any TOTP-compatible app such as Google Authenticator, 1Password or Authy."
          />
          <FormField label="Current Password" htmlFor="mfa-setup-password" required>
            <Input
              id="mfa-setup-password"
              type="password"
              autoComplete="current-password"
              value={mfaPassword}
              onChange={(event) => {
                setMfaError("")
                setMfaPassword(event.target.value)
              }}
              placeholder="Confirm your password…"
            />
          </FormField>
          <Button
            type="button"
            disabled={mfaSetupMutation.isPending || !mfaPassword}
            onClick={() => mfaSetupMutation.mutate(mfaPassword || undefined)}
          >
            {mfaSetupMutation.isPending ? "Preparing…" : "Set Up Authenticator"}
          </Button>
        </div>
      )}
      <FormError message={mfaError} />
    </Panel>
  )
}

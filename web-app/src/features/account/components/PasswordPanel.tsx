"use client"

import { type FormEvent, useState } from "react"
import { signOut } from "next-auth/react"
import { useMutation } from "@tanstack/react-query"
import { CheckCircleIcon, KeyIcon } from "@heroicons/react/24/outline"
import {
  changeAccountPassword,
  managedByProvider,
  type AccountProfile,
} from "@/features/account/accountApi"
import { FormError } from "@/features/account/components/FormError"
import { SectionIntro } from "@/features/account/components/SectionIntro"
import { Button } from "@/components/ui/button"
import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/ui/panel"
import { StatusState } from "@/components/ui/status-state"
import { Text } from "@/components/ui/text"
import { useToast } from "@/lib/hooks/useToast"
import { cn } from "@/lib/cn"

function SecurityPoint({ title, description }: { title: string; description: string }) {
  return (
    <li className="flex gap-3 rounded-xl border border-stone-200 bg-white/75 p-3.5">
      <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
      <div className="min-w-0">
        <Text as="p" weight="bold" className="text-emerald-950">
          {title}
        </Text>
        <Text as="p" variant="caption" className="mt-1 text-stone-500">
          {description}
        </Text>
      </div>
    </li>
  )
}

function PasswordStrength({ password }: { password: string }) {
  const score =
    Number(password.length >= 8) +
    Number(/[a-z]/.test(password) && /[A-Z]/.test(password)) +
    Number(/[0-9!@#$%^&*(),.?":{}|<>]/.test(password))
  const label =
    password.length === 0
      ? "Enter a new password"
      : score === 3
        ? "Strong"
        : score === 2
          ? "Good"
          : "Needs more strength"

  return (
    <div className="space-y-2" aria-live="polite">
      <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={cn(
              "h-1.5 rounded-full transition-colors",
              score >= step
                ? score === 3
                  ? "bg-emerald-600"
                  : "bg-lime-500"
                : "bg-emerald-950/10",
            )}
          />
        ))}
      </div>
      <Text as="p" variant="caption" className="text-stone-500">
        Password strength: <span className="font-bold text-emerald-800">{label}</span>
      </Text>
    </div>
  )
}

export function PasswordPanel({ provider }: { provider: AccountProfile["authProvider"] }) {
  const managedBy = managedByProvider(provider)
  const toast = useToast()
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [passwordError, setPasswordError] = useState("")

  const changePasswordMutation = useMutation({
    mutationFn: changeAccountPassword,
    onSuccess: async () => {
      toast.success("Password changed. Please sign in again.")
      await signOut({ callbackUrl: "/login?passwordChanged=1" })
    },
    onError: (error) => setPasswordError(error.message),
  })

  const handlePasswordSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPasswordError("")
    if (!currentPassword) {
      setPasswordError("Enter your current password to continue.")
      return
    }
    if (newPassword.length < 8) {
      setPasswordError("Use at least 8 characters for your new password.")
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.")
      return
    }
    changePasswordMutation.mutate({ currentPassword, newPassword })
  }

  return (
    <Panel className="overflow-hidden p-0">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 p-4 sm:p-6 lg:p-7">
          <SectionIntro
            title="Password & Security"
            description="Protect your account and invalidate old sessions when your password changes."
          />
          {managedBy ? (
            <StatusState
              tone="empty"
              title={`Password Managed by ${managedBy}`}
              description={`Open your ${managedBy} Account settings to update your password. Your MJD profile stays connected automatically.`}
            />
          ) : (
            <form className="max-w-2xl space-y-5" onSubmit={handlePasswordSubmit} noValidate>
              <FormField label="Current Password" htmlFor="current-password" required>
                <Input
                  id="current-password"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => {
                    setPasswordError("")
                    setCurrentPassword(event.target.value)
                  }}
                  placeholder="Enter your current password…"
                  required
                />
              </FormField>
              <FormField
                label="New Password"
                htmlFor="new-password"
                hint="Use 8 or more characters with mixed character types."
                required
              >
                <Input
                  id="new-password"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={newPassword}
                  onChange={(event) => {
                    setPasswordError("")
                    setNewPassword(event.target.value)
                  }}
                  placeholder="Create a strong password…"
                  required
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "password-form-error" : "new-password-hint"}
                />
              </FormField>
              <PasswordStrength password={newPassword} />
              <FormField label="Confirm New Password" htmlFor="confirm-password" required>
                <Input
                  id="confirm-password"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => {
                    setPasswordError("")
                    setConfirmPassword(event.target.value)
                  }}
                  placeholder="Repeat your new password…"
                  required
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "password-form-error" : undefined}
                />
              </FormField>
              <FormError id="password-form-error" message={passwordError} />
              <Button type="submit" disabled={changePasswordMutation.isPending}>
                {changePasswordMutation.isPending ? (
                  "Changing…"
                ) : (
                  <>
                    <KeyIcon className="h-4 w-4" aria-hidden="true" /> Change Password & Sign Out
                  </>
                )}
              </Button>
            </form>
          )}
        </div>

        <aside
          className="border-t border-stone-200 bg-emerald-50 p-4 sm:p-6 lg:border-t-0 lg:border-l lg:p-7"
          aria-label="Security guidance"
        >
          <Text as="h2" variant="title" weight="bold" className="text-emerald-950">
            Security Checklist
          </Text>
          <ul className="mt-5 space-y-3">
            <SecurityPoint
              title="Unique Password"
              description="Do not reuse a password from another account."
            />
            <SecurityPoint
              title="Sessions Reset"
              description="A password change signs out every active session."
            />
            <SecurityPoint
              title="Private Credentials"
              description="MJD Football Scout never asks for your password by email."
            />
          </ul>
        </aside>
      </div>
    </Panel>
  )
}

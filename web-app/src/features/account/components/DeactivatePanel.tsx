"use client"

import { useState } from "react"
import { signOut } from "next-auth/react"
import { useMutation } from "@tanstack/react-query"
import {
  ExclamationTriangleIcon,
  InformationCircleIcon,
  TrashIcon,
} from "@heroicons/react/24/outline"
import { deactivateAccount, type AccountProfile } from "@/features/account/accountApi"
import { FormError } from "@/features/account/components/FormError"
import { SectionIntro } from "@/features/account/components/SectionIntro"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/ui/panel"
import { Text } from "@/components/ui/text"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/lib/hooks/useToast"

export function DeactivatePanel({ provider }: { provider: AccountProfile["authProvider"] }) {
  const toast = useToast()
  const [deactivationPassword, setDeactivationPassword] = useState("")
  const [deactivationReason, setDeactivationReason] = useState("")
  const [deactivationError, setDeactivationError] = useState("")
  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false)

  const deactivateMutation = useMutation({
    mutationFn: deactivateAccount,
    onSuccess: async () => {
      toast.success("Your account has been deactivated.")
      await signOut({ callbackUrl: "/login?accountDeactivated=1" })
    },
    onError: (error) => {
      setDeactivateDialogOpen(false)
      setDeactivationError(error.message)
    },
  })

  const requestDeactivation = () => {
    setDeactivationError("")
    if (provider !== "google" && !deactivationPassword) {
      setDeactivationError("Enter your current password before deactivating your account.")
      return
    }
    setDeactivateDialogOpen(true)
  }

  return (
    <>
      <Panel className="overflow-hidden border-red-200 bg-white p-0">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6 p-4 sm:p-6 lg:p-7">
            <SectionIntro
              title="Deactivate Account"
              description="Disable access without deleting your database record."
              tone="danger"
            />
            <div className="max-w-2xl space-y-5">
              {provider !== "google" ? (
                <FormField label="Current Password" htmlFor="deactivation-password" required>
                  <Input
                    id="deactivation-password"
                    name="deactivationPassword"
                    type="password"
                    autoComplete="current-password"
                    value={deactivationPassword}
                    onChange={(event) => {
                      setDeactivationError("")
                      setDeactivationPassword(event.target.value)
                    }}
                    placeholder="Confirm with your password…"
                    required
                    aria-invalid={Boolean(deactivationError)}
                    aria-describedby={deactivationError ? "deactivation-error" : undefined}
                  />
                </FormField>
              ) : null}
              <FormField
                label="Reason (Optional)"
                htmlFor="deactivation-reason"
                hint={`${deactivationReason.length}/300 characters`}
              >
                <Textarea
                  id="deactivation-reason"
                  name="deactivationReason"
                  autoComplete="off"
                  value={deactivationReason}
                  onChange={(event) => setDeactivationReason(event.target.value)}
                  placeholder="Tell us why you are leaving…"
                  maxLength={300}
                />
              </FormField>
              <FormError id="deactivation-error" message={deactivationError} />
              <Button
                type="button"
                variant="danger"
                disabled={deactivateMutation.isPending}
                onClick={requestDeactivation}
              >
                <TrashIcon className="h-4 w-4" aria-hidden="true" /> Deactivate My Account
              </Button>
            </div>
          </div>

          <aside
            className="bg-danger-subtle border-t border-red-200 p-4 sm:p-6 lg:border-t-0 lg:border-l lg:p-7"
            aria-label="Deactivation information"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
              <ExclamationTriangleIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <Text as="h2" variant="title" weight="bold" className="mt-4 text-red-900">
              What Happens Next?
            </Text>
            <ul className="mt-4 space-y-3 text-sm text-red-900/70">
              <li className="flex gap-2">
                <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> You
                are signed out immediately.
              </li>
              <li className="flex gap-2">
                <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{" "}
                Future sign-in attempts are blocked.
              </li>
              <li className="flex gap-2">
                <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{" "}
                Your account remains marked as deactivated in the database.
              </li>
            </ul>
          </aside>
        </div>
      </Panel>

      <ConfirmDialog
        open={deactivateDialogOpen}
        onOpenChange={setDeactivateDialogOpen}
        title="Deactivate Your Account?"
        description="You will be signed out immediately. Your account remains stored but cannot be used to sign in."
        confirmLabel="Deactivate Account"
        onConfirm={() =>
          deactivateMutation.mutate({
            password: deactivationPassword || undefined,
            reason: deactivationReason.trim() || undefined,
          })
        }
        isConfirming={deactivateMutation.isPending}
      />
    </>
  )
}

"use client"

import { useState } from "react"
import { signOut } from "next-auth/react"
import { useMutation } from "@tanstack/react-query"
import {
  ExclamationTriangleIcon,
  InformationCircleIcon,
  TrashIcon,
} from "@heroicons/react/24/outline"
import { deleteAccount, type AccountProfile } from "@/features/account/accountApi"
import { FormError } from "@/features/account/components/FormError"
import { SectionIntro } from "@/features/account/components/SectionIntro"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/ui/panel"
import { Text } from "@/components/ui/text"
import { useToast } from "@/lib/hooks/useToast"

export function DeleteAccountPanel({ provider }: { provider: AccountProfile["authProvider"] }) {
  const toast = useToast()
  const [password, setPassword] = useState("")
  const [deletionError, setDeletionError] = useState("")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  const deleteMutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: async () => {
      toast.success("Your account has been deleted.")
      await signOut({ callbackUrl: "/login?accountDeleted=1" })
    },
    onError: (error) => {
      setDeleteDialogOpen(false)
      setDeletionError(error.message)
    },
  })

  const requestDeletion = () => {
    setDeletionError("")
    if (provider === "credentials" && !password) {
      setDeletionError("Enter your current password before deleting your account.")
      return
    }
    setDeleteDialogOpen(true)
  }

  return (
    <>
      <Panel className="overflow-hidden border-red-200 bg-white p-0">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6 p-4 sm:p-6 lg:p-7">
            <SectionIntro
              title="Delete Account"
              description="Permanently delete your account and everything in it."
              tone="danger"
            />
            <div className="max-w-2xl space-y-5">
              {provider === "credentials" ? (
                <FormField label="Current Password" htmlFor="deletion-password" required>
                  <Input
                    id="deletion-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => {
                      setDeletionError("")
                      setPassword(event.target.value)
                    }}
                    placeholder="Confirm with your password…"
                    required
                    aria-invalid={Boolean(deletionError)}
                    aria-describedby={deletionError ? "deletion-error" : undefined}
                  />
                </FormField>
              ) : null}
              <FormError id="deletion-error" message={deletionError} />
              <Button
                type="button"
                variant="danger"
                disabled={deleteMutation.isPending}
                onClick={requestDeletion}
              >
                <TrashIcon className="h-4 w-4" aria-hidden="true" /> Delete My Account
              </Button>
            </div>
          </div>

          <aside
            className="bg-danger-subtle border-t border-red-200 p-4 sm:p-6 lg:border-t-0 lg:border-l lg:p-7"
            aria-label="Deletion information"
          >
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
              <ExclamationTriangleIcon className="h-5 w-5" aria-hidden="true" />
            </div>
            <Text as="h2" variant="title" weight="bold" className="mt-4 text-red-900">
              What Gets Deleted?
            </Text>
            <ul className="mt-4 space-y-3 text-sm text-red-900/70">
              <li className="flex gap-2">
                <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{" "}
                Your profile, sign-in data and preferences.
              </li>
              <li className="flex gap-2">
                <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{" "}
                Your watchlists, squads, scouting reports and recruitment data.
              </li>
              <li className="flex gap-2">
                <InformationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> You
                are signed out on every device. This cannot be undone.
              </li>
            </ul>
          </aside>
        </div>
      </Panel>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Your Account?"
        description="Your account and all of your data will be permanently deleted. This cannot be undone."
        confirmLabel="Delete Account"
        onConfirm={() =>
          deleteMutation.mutate({
            password: password || undefined,
          })
        }
        isConfirming={deleteMutation.isPending}
      />
    </>
  )
}

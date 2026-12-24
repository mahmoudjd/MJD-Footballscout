"use client"

import { type FormEvent, useState } from "react"
import { useSession } from "next-auth/react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  updateAccountProfile,
  managedByProvider,
  type AccountProfile,
} from "@/features/account/accountApi"
import { SectionIntro } from "@/features/account/components/SectionIntro"
import { Button } from "@/components/ui/button"
import { FormField } from "@/components/ui/form-field"
import { Input } from "@/components/ui/input"
import { LoadingSkeleton } from "@/components/ui/loading-skeleton"
import { Panel } from "@/components/ui/panel"
import { Text } from "@/components/ui/text"
import { useToast } from "@/lib/hooks/useToast"
import { queryKeys } from "@/lib/react-query/query-keys"

const accountDateFormatter = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" })

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1)

function AccountFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-4 border-b border-stone-200 py-3.5 first:pt-0 last:border-0 last:pb-0">
      <span className="shrink-0 text-sm text-stone-500">{label}</span>
      <b className="min-w-0 truncate text-sm text-emerald-950" title={value}>
        {value}
      </b>
    </div>
  )
}

interface ProfilePanelProps {
  /** Missing while the account is loading. */
  profile?: AccountProfile
  role: string
  email: string
  savedName: string
  /** The unsaved name also shows in the page header, so the page keeps it. */
  name: string
  onNameChange: (name: string | null) => void
}

export function ProfilePanel({
  profile,
  role,
  email,
  savedName,
  name,
  onNameChange,
}: ProfilePanelProps) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const { update } = useSession()
  const [profileError, setProfileError] = useState("")
  const profileIsDirty = name.trim() !== savedName.trim()
  const managedBy = managedByProvider(profile?.authProvider)
  const providerLabel = managedBy ?? "Email & Password"
  const memberSince = profile?.createdAt
    ? accountDateFormatter.format(new Date(profile.createdAt))
    : "—"

  const updateProfileMutation = useMutation({
    mutationFn: () => updateAccountProfile(name.trim()),
    onSuccess: async (updatedProfile) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.account.profile }),
        update({ name: updatedProfile.name }),
      ])
      onNameChange(null)
      toast.success("Profile updated successfully.")
    },
    onError: () => setProfileError("Profile could not be updated. Please try again."),
  })

  const handleProfileSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProfileError("")
    if (!name.trim()) {
      setProfileError("Enter the display name you want to use.")
      return
    }
    if (!profileIsDirty) {
      toast.info("Your profile is already up to date.")
      return
    }
    updateProfileMutation.mutate()
  }

  return (
    <Panel className="overflow-hidden p-0">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6 p-4 sm:p-6 lg:p-7">
          <SectionIntro
            title="Personal Information"
            description="Control the identity displayed throughout your scouting workspace."
          />
          {!profile ? (
            <LoadingSkeleton layout="form" label="Loading Account Details…" />
          ) : (
            <form className="max-w-2xl space-y-5" onSubmit={handleProfileSubmit} noValidate>
              <FormField
                label="Display Name"
                htmlFor="account-name"
                error={profileError}
                hint={
                  !profileError ? "This name appears in your account menu and activity." : undefined
                }
                required
              >
                <Input
                  id="account-name"
                  name="name"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => {
                    setProfileError("")
                    onNameChange(event.target.value)
                  }}
                  placeholder="Example: Alex Morgan…"
                  maxLength={80}
                  required
                  aria-invalid={Boolean(profileError)}
                  aria-describedby={profileError ? "account-name-error" : "account-name-hint"}
                />
              </FormField>
              <FormField
                label="Email Address"
                htmlFor="account-email"
                hint={
                  managedBy
                    ? `${managedBy} manages this email address.`
                    : "This email address can't be changed here."
                }
              >
                <Input
                  id="account-email"
                  name="email"
                  type="email"
                  value={profile.email}
                  readOnly
                  disabled
                />
              </FormField>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button type="submit" disabled={updateProfileMutation.isPending || !profileIsDirty}>
                  {updateProfileMutation.isPending ? "Saving…" : "Save Profile Changes"}
                </Button>
                {profileIsDirty ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      onNameChange(null)
                      setProfileError("")
                    }}
                  >
                    Discard Changes
                  </Button>
                ) : (
                  <Text as="p" variant="caption" className="px-2 text-stone-500">
                    Your profile is up to date.
                  </Text>
                )}
              </div>
            </form>
          )}
        </div>

        <aside
          className="border-t border-stone-200 bg-emerald-50 p-4 sm:p-6 lg:border-t-0 lg:border-l lg:p-7"
          aria-label="Account snapshot"
        >
          <Text as="h2" variant="title" weight="bold" className="text-emerald-950">
            Account Snapshot
          </Text>
          <Text as="p" variant="caption" className="mt-1 text-stone-500">
            Your membership and sign-in details.
          </Text>
          <div className="mt-5 space-y-3">
            <AccountFact label="Role" value={capitalize(role)} />
            <AccountFact label="Sign-In" value={providerLabel} />
            <AccountFact label="Member Since" value={memberSince} />
            <AccountFact label="Email" value={email || "—"} />
          </div>
        </aside>
      </div>
    </Panel>
  )
}

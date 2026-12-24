"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { updateNotificationPreferences, type AccountProfile } from "@/features/account/accountApi"
import { SectionIntro } from "@/features/account/components/SectionIntro"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/ui/panel"
import { Text } from "@/components/ui/text"
import { useToast } from "@/lib/hooks/useToast"
import { queryKeys } from "@/lib/react-query/query-keys"

export function NotificationPanel({ profile }: { profile?: AccountProfile }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const notificationMutation = useMutation({
    mutationFn: updateNotificationPreferences,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.account.profile })
      toast.success("Email preferences updated.")
    },
    onError: () => toast.error("Email preferences could not be updated."),
  })

  return (
    <Panel className="space-y-5">
      <SectionIntro
        title="Email Notifications"
        description="Control important account and security alerts."
      />
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 bg-emerald-50/45 p-4">
        <Input
          type="checkbox"
          className="mt-1 h-5 min-h-0 w-5 rounded-sm p-0 accent-emerald-700 shadow-none"
          checked={profile?.securityEmailsEnabled ?? true}
          disabled={notificationMutation.isPending}
          onChange={(event) =>
            notificationMutation.mutate({ securityEmailsEnabled: event.target.checked })
          }
        />
        <span>
          <Text as="span" weight="bold">
            Account and security emails
          </Text>
          <Text as="span" variant="caption" className="mt-1 block text-stone-500">
            Receive alerts for password changes, MFA changes and other security-sensitive actions.
          </Text>
        </span>
      </label>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-stone-200 bg-emerald-50/45 p-4">
        <Input
          type="checkbox"
          className="mt-1 h-5 min-h-0 w-5 rounded-sm p-0 accent-emerald-700 shadow-none"
          checked={profile?.onboardingEmailsEnabled ?? true}
          disabled={notificationMutation.isPending}
          onChange={(event) =>
            notificationMutation.mutate({ onboardingEmailsEnabled: event.target.checked })
          }
        />
        <span>
          <Text as="span" weight="bold">
            Getting-started emails
          </Text>
          <Text as="span" variant="caption" className="mt-1 block text-stone-500">
            Receive two short guides about watchlists and recruitment planning.
          </Text>
        </span>
      </label>
      <div className="rounded-xl border border-stone-200 bg-white p-4">
        <Text as="p" variant="overline" className="text-stone-500">
          Email status
        </Text>
        <Text as="p" weight="bold" className="mt-1 text-emerald-950">
          {profile?.emailVerified ? "Verified" : "Verification required"}
        </Text>
        <Text as="p" variant="caption" className="mt-1 break-all text-stone-500">
          {profile?.email}
        </Text>
      </div>
    </Panel>
  )
}

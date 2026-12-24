import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  changeAccountPassword,
  deactivateAccount,
  disableMfa,
  enableMfa,
  getAccountProfile,
  startMfaSetup,
  updateAccountProfile,
  updateNotificationPreferences,
} from "@/src/api/account";
import { useAuth } from "@/src/context/AuthContext";
import type { AccountProfile } from "@/src/data/Types";
import { queryKeys } from "@/src/queries/queryKeys";
import { useAuthorizedRequest } from "@/src/utils/useAuthorizedRequest";

export type EmailPreference = "securityEmailsEnabled" | "onboardingEmailsEnabled";

export function useProfile() {
  const { isAuthenticated, session } = useAuth();
  const authorized = useAuthorizedRequest();
  return useQuery({
    queryKey: queryKeys.profile(session?.id),
    enabled: isAuthenticated,
    queryFn: () => authorized(getAccountProfile),
  });
}

function useEditProfile() {
  const queryKey = queryKeys.profile(useAuth().session?.id);
  const queryClient = useQueryClient();
  return (changes: Partial<AccountProfile>) =>
    queryClient.setQueryData<AccountProfile>(
      queryKey,
      (current) => current && { ...current, ...changes },
    );
}

export function useRename() {
  const { updateSession } = useAuth();
  const authorized = useAuthorizedRequest();
  const editProfile = useEditProfile();
  return useMutation({
    mutationFn: (name: string) => authorized((token) => updateAccountProfile(token, name)),
    onSuccess: ({ name }) => {
      editProfile({ name });
      updateSession({ name });
    },
  });
}

export function useSetEmailPreference() {
  const authorized = useAuthorizedRequest();
  const editProfile = useEditProfile();
  return useMutation({
    mutationFn: ({ key, value }: { key: EmailPreference; value: boolean }) =>
      authorized((token) => updateNotificationPreferences(token, { [key]: value })),
    onMutate: ({ key, value }) => {
      editProfile({ [key]: value });
    },
    onError: (_error, { key, value }) => {
      editProfile({ [key]: !value });
    },
  });
}

export function useChangePassword() {
  const authorized = useAuthorizedRequest();
  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      authorized((token) => changeAccountPassword(token, input)),
    // Do not keep passwords in memory.
    gcTime: 0,
  });
}

export function useDeactivateAccount() {
  const { logout } = useAuth();
  const authorized = useAuthorizedRequest();
  return useMutation({
    mutationFn: (input: { password?: string; reason?: string }) =>
      authorized((token) => deactivateAccount(token, input)),
    onSuccess: () => logout(),
    gcTime: 0,
  });
}

export function useMfaMutations() {
  const authorized = useAuthorizedRequest();
  const editProfile = useEditProfile();
  return {
    setup: useMutation({
      mutationFn: (password?: string) => authorized((token) => startMfaSetup(token, password)),
      gcTime: 0,
    }),
    enable: useMutation({
      mutationFn: (code: string) => authorized((token) => enableMfa(token, code)),
      onSuccess: () => {
        editProfile({ mfaEnabled: true });
      },
      gcTime: 0,
    }),
    disable: useMutation({
      mutationFn: (input: { code: string; password?: string }) =>
        authorized((token) => disableMfa(token, input)),
      onSuccess: () => {
        editProfile({ mfaEnabled: false });
      },
      gcTime: 0,
    }),
  };
}

import { useCallback, useRef } from "react";
import { useAuth } from "@/src/context/AuthContext";
import { runAuthorizedRequest } from "@/src/utils/runAuthorizedRequest";

/** Runs a request with the current access token and refreshes it when it has expired. */
export function useAuthorizedRequest() {
  const { session, refreshSession } = useAuth();
  // Several requests in a row must see a token that was refreshed in between.
  const latest = useRef({ session, refreshSession });
  latest.current = { session, refreshSession };

  return useCallback(
    <T,>(request: (accessToken: string) => Promise<T>) =>
      runAuthorizedRequest({ ...latest.current, request }),
    [],
  );
}

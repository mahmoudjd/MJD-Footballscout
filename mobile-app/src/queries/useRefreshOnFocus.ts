import { useCallback, useRef } from "react";
import { useFocusEffect } from "expo-router";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";

/** Screens stay mounted in the tabs, so coming back to one has to update its data. */
export function useRefreshOnFocus(queryKey: QueryKey) {
  const queryClient = useQueryClient();
  const isFirstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      // The first load happens anyway.
      if (isFirstFocus.current) isFirstFocus.current = false;
      else void queryClient.invalidateQueries({ queryKey });
    }, [queryClient, queryKey]),
  );
}

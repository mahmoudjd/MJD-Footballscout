import React, { useMemo, useState } from "react";
import { StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import CompareResults, { RESULT_PAGE_SIZE } from "@/src/components/compare/CompareResults";
import CompareSelection, { initialCandidateFilter } from "@/src/components/compare/CompareSelection";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import FeatureGuide, { GuideSection } from "@/src/components/ui/FeatureGuide";
import LoadingState, { LoadingSection } from "@/src/components/ui/LoadingState";
import ScreenHeader from "@/src/components/nav/ScreenHeader";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import { spacing } from "@/src/constants/Theme";
import { useAuth } from "@/src/context/AuthContext";
import type { ComparePlayersResponse } from "@/src/data/Types";
import { useAllPlayers, useComparePlayers } from "@/src/queries/players";
import { queryKeys } from "@/src/queries/queryKeys";
import { useRefreshOnFocus } from "@/src/queries/useRefreshOnFocus";
import { showError } from "@/src/utils/showError";

const compareGuideSections: GuideSection[] = [
  {
    id: "select",
    title: "Select players",
    description: "Pick at least two players before running a comparison.",
    steps: [
      "Use search to find names, clubs, countries, or positions.",
      "Tap rows to add or remove players from selection.",
      "Use Compare all for a global ranking across all players.",
    ],
  },
  {
    id: "run",
    title: "Run and refresh",
    description: "Results are generated from your latest selection.",
    steps: [
      "Tap Compare selected to see the players side by side.",
      "Use Change players to return to the selection.",
      "Use Clear to empty the selection.",
    ],
  },
  {
    id: "read",
    title: "Read results",
    description: "Use the bars and the ranking to decide quickly.",
    steps: [
      "Two players are shown side by side; the weaker value is faded.",
      "More players are ranked by their final score.",
      "Use Show more results to expand long rankings.",
    ],
  },
];

export default function CompareScreen() {
  const { player: preselected } = useLocalSearchParams<{ player?: string }>();
  const { isAuthenticated, isAuthReady } = useAuth();
  // Only asked for here: asking again below this screen's loading state would never settle after an error.
  const playersQuery = useAllPlayers();
  const players = useMemo(() => playersQuery.data ?? [], [playersQuery.data]);
  const compare = useComparePlayers();
  const [showResults, setShowResults] = useState(false);
  const [filter, setFilter] = useState(initialCandidateFilter);
  const [selectedIds, setSelectedIds] = useState<string[]>(preselected ? [preselected] : []);
  const [resultLimit, setResultLimit] = useState(RESULT_PAGE_SIZE);
  const [applied, setApplied] = useState<{
    ids: string[];
    comparison: ComparePlayersResponse;
  } | null>(null);
  useRefreshOnFocus(queryKeys.allPlayers);

  const toggle = (playerId: string) =>
    setSelectedIds((current) =>
      current.includes(playerId) ? current.filter((id) => id !== playerId) : [...current, playerId],
    );

  const runComparison = (selection: string[] | "all") =>
    compare.mutate(selection, {
      onSuccess: (comparison) => {
        const ids = selection === "all" ? players.map(({ _id }) => _id) : selection;
        setSelectedIds(ids);
        setApplied({ ids, comparison });
        setShowResults(true);
        setResultLimit(RESULT_PAGE_SIZE);
      },
      onError: (error) => showError("Error", error),
    });

  if (!isAuthReady) {
    return <LoadingState label="Loading comparison" />;
  }

  if (!isAuthenticated) {
    return <AuthRequiredState message="Compare is available only for logged-in users." />;
  }

  if (playersQuery.isLoading) {
    return <LoadingState label="Loading players" />;
  }

  return (
    <ScreenContainer edgeToEdge style={styles.container}>
      <ScreenHeader fixed title="Compare">
        <FeatureGuide
          guideId="compare"
          title="Compare Guide"
          description="This guide helps you select players, run comparisons, and read ranking output."
          sections={compareGuideSections}
          triggerLabel="Compare help"
        />
      </ScreenHeader>

      {compare.isPending ? (
        <LoadingSection layout="summary" label="Building comparison" />
      ) : showResults && applied ? (
        <CompareResults
          players={players}
          comparison={applied.comparison}
          comparedCount={applied.ids.length}
          limit={resultLimit}
          setLimit={setResultLimit}
          onChangePlayers={() => setShowResults(false)}
        />
      ) : (
        <CompareSelection
          players={players}
          loadFailed={playersQuery.isLoadingError}
          onRetry={playersQuery.refetch}
          selectedIds={selectedIds}
          filter={filter}
          setFilter={setFilter}
          onToggle={toggle}
          onCompare={runComparison}
          onClear={() => setSelectedIds([])}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md, paddingHorizontal: spacing.lg },
});

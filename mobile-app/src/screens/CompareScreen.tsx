import React, { useContext, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import CompareResults, { RESULT_PAGE_SIZE } from "@/src/components/compare/CompareResults";
import CompareSelection, { initialCandidateFilter } from "@/src/components/compare/CompareSelection";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import FeatureGuide, { GuideSection } from "@/src/components/ui/FeatureGuide";
import LoadingState from "@/src/components/ui/LoadingState";
import PageHeaderCard from "@/src/components/ui/PageHeaderCard";
import PressableScale from "@/src/components/ui/PressableScale";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import Colors from "@/src/constants/Colors";
import { radius } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import { useAuth } from "@/src/context/AuthContext";
import type { ComparePlayersResponse } from "@/src/data/Types";
import { useAllPlayers, useComparePlayers } from "@/src/queries/players";
import { queryKeys } from "@/src/queries/queryKeys";
import { useRefreshOnFocus } from "@/src/queries/useRefreshOnFocus";
import { showError } from "@/src/utils/showError";

type CompareTab = "selection" | "results";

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
      "Tap Compare selected players to generate metrics.",
      "If selection changes, run comparison again to refresh output.",
      "Use Clear to reset the whole compare state.",
    ],
  },
  {
    id: "read",
    title: "Read results",
    description: "Use leaders and ranking table to decide quickly.",
    steps: [
      "Leaders highlight top ELO, value, age, and recent activity.",
      "Results table includes rank, profile columns, and final score.",
      "Use Show more results to expand long rankings.",
    ],
  },
];

export default function CompareScreen() {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const { isAuthenticated, isAuthReady } = useAuth();
  // Only asked for here: asking again below this screen's loading state would never settle after an error.
  const playersQuery = useAllPlayers();
  const players = useMemo(() => playersQuery.data ?? [], [playersQuery.data]);
  const compare = useComparePlayers();
  const [activeTab, setActiveTab] = useState<CompareTab>("selection");
  const [filter, setFilter] = useState(initialCandidateFilter);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [resultLimit, setResultLimit] = useState(RESULT_PAGE_SIZE);
  const [applied, setApplied] = useState<{
    ids: string[];
    comparison: ComparePlayersResponse;
  } | null>(null);
  useRefreshOnFocus(queryKeys.allPlayers);

  const isDirty = selectedIds.join() !== (applied?.ids ?? []).join();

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
        setActiveTab("results");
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
      <PageHeaderCard
        icon="git-compare-outline"
        title="Compare Players"
        subtitle="Compare selected players or run a full ranking for all players."
        style={styles.pageHeader}
      >
        <View style={styles.guideRow}>
          <FeatureGuide
            guideId="compare"
            title="Compare Guide"
            description="This guide helps you select players, run comparisons, and read ranking output."
            sections={compareGuideSections}
            triggerLabel="Compare help"
          />
        </View>
      </PageHeaderCard>

      <View style={styles.tabRow}>
        {(["selection", "results"] as CompareTab[]).map((tab) => {
          const active = activeTab === tab;
          const icon = tab === "selection" ? "people-outline" : "podium-outline";
          return (
            <PressableScale
              key={tab}
              scaleTo={0.96}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              containerStyle={styles.tabButtonWrap}
              style={[
                styles.tabButton,
                {
                  backgroundColor: active ? colors.accent : colors.card,
                  borderColor: active ? colors.accent : colors.border,
                },
              ]}
              onPress={() => setActiveTab(tab)}
            >
              <Ionicons name={icon} size={16} color={active ? colors.accentText : colors.notification} />
              <Text
                style={[
                  styles.tabButtonText,
                  { color: active ? colors.accentText : colors.notification },
                ]}
              >
                {tab === "selection" ? "Selection" : "Results"}
              </Text>
            </PressableScale>
          );
        })}
      </View>

      {activeTab === "selection" ? (
        <CompareSelection
          players={players}
          loadFailed={playersQuery.isLoadingError}
          onRetry={playersQuery.refetch}
          selectedIds={selectedIds}
          filter={filter}
          setFilter={setFilter}
          isComparing={compare.isPending}
          isDirty={isDirty}
          canClear={selectedIds.length > 0 || Boolean(applied)}
          onToggle={toggle}
          onCompare={runComparison}
          onClear={() => {
            setSelectedIds([]);
            setApplied(null);
          }}
        />
      ) : (
        <CompareResults
          players={players}
          comparison={applied?.comparison}
          comparedCount={applied?.ids.length ?? 0}
          selectionChanged={isDirty && selectedIds.length >= 2}
          isComparing={compare.isPending}
          limit={resultLimit}
          setLimit={setResultLimit}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
  },
  pageHeader: {
    marginBottom: 12,
  },
  guideRow: {
    alignSelf: "flex-start",
  },
  tabRow: {
    flexDirection: "row",
    marginBottom: 12,
    gap: 8,
  },
  tabButtonWrap: {
    flex: 1,
  },
  tabButton: {
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  tabButtonText: {
    fontWeight: "800",
    letterSpacing: -0.2,
  },
});

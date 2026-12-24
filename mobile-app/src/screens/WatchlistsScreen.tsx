import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import CreateWatchlistForm from "@/src/components/watchlists/CreateWatchlistForm";
import WatchlistBoards from "@/src/components/watchlists/WatchlistBoards";
import WatchlistPlayers from "@/src/components/watchlists/WatchlistPlayers";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import FeatureGuide, { GuideSection } from "@/src/components/ui/FeatureGuide";
import LoadingState from "@/src/components/ui/LoadingState";
import PageHeaderCard from "@/src/components/ui/PageHeaderCard";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import { useAuth } from "@/src/context/AuthContext";
import { queryKeys } from "@/src/queries/queryKeys";
import { useRefreshOnFocus } from "@/src/queries/useRefreshOnFocus";
import { useWatchlists } from "@/src/queries/watchlists";

const watchlistGuideSections: GuideSection[] = [
  {
    id: "boards",
    title: "Create boards",
    description: "Boards help you organize scouting targets by theme or transfer window.",
    steps: [
      "Create a clear board name, then optional description.",
      "Use multiple boards for different age groups or positions.",
      "Tap a board in list to make it active.",
    ],
  },
  {
    id: "players",
    title: "Manage players",
    description: "Add, remove, and reorder players inside active board.",
    steps: [
      "Tap Add players, then search and tick everyone you need.",
      "Use arrow buttons to change tracking order.",
      "Remove players when priorities change.",
    ],
  },
  {
    id: "maintenance",
    title: "Maintenance",
    description: "Keep boards clean and focused for decision making.",
    steps: [
      "Delete old boards that are no longer needed.",
      "Review updated dates to track recent activity.",
      "Keep board count concise for faster workflows.",
    ],
  },
];

export default function WatchlistsScreen() {
  const { isAuthenticated, isAuthReady } = useAuth();
  const { data: watchlists } = useWatchlists();
  const [chosenId, setChosenId] = useState("");
  useRefreshOnFocus(queryKeys.watchlists);

  // The first watchlist is open until another one is chosen, also after deleting one.
  const selectedId =
    (watchlists?.find((item) => item._id === chosenId) ?? watchlists?.[0])?._id ?? "";

  if (!isAuthReady) {
    return <LoadingState layout="list" label="Loading watchlists" />;
  }

  if (!isAuthenticated) {
    return (
      <AuthRequiredState
        message="Watchlists are available only for logged-in users."
      />
    );
  }

  return (
    <ScreenContainer edgeToEdge style={styles.container}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={styles.pageScroll}
        contentContainerStyle={styles.pageContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <PageHeaderCard
          icon="heart-outline"
          title="Watchlists"
          subtitle="Create personal watchlists and track your target players."
          style={styles.pageHeader}
        >
          <View style={styles.guideRow}>
            <FeatureGuide
              guideId="watchlists"
              title="Watchlists Guide"
              description="Use watchlists to organize player targets and maintain scouting priorities."
              sections={watchlistGuideSections}
              triggerLabel="Watchlists help"
            />
          </View>
        </PageHeaderCard>

        <CreateWatchlistForm onCreated={setChosenId} />
        <WatchlistBoards selectedId={selectedId} onSelect={setChosenId} />
        <WatchlistPlayers watchlistId={selectedId} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
  },
  pageScroll: {
    flex: 1,
    marginTop: 0,
  },
  pageContent: {
    paddingBottom: 10,
  },
  pageHeader: {
    marginBottom: 8,
  },
  guideRow: {
    alignSelf: "flex-start",
  },
});

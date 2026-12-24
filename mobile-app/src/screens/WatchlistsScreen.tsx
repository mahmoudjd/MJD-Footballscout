import React, { useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import CreateWatchlistForm from "@/src/components/watchlists/CreateWatchlistForm";
import WatchlistBoards from "@/src/components/watchlists/WatchlistBoards";
import WatchlistPlayers from "@/src/components/watchlists/WatchlistPlayers";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import FeatureGuide, { GuideSection } from "@/src/components/ui/FeatureGuide";
import LoadingState from "@/src/components/ui/LoadingState";
import IconButton from "@/src/components/ui/IconButton";
import ScreenHeader from "@/src/components/nav/ScreenHeader";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import { spacing } from "@/src/constants/Theme";
import { useAuth } from "@/src/context/AuthContext";
import { queryKeys } from "@/src/queries/queryKeys";
import { useRefreshOnFocus } from "@/src/queries/useRefreshOnFocus";
import { useWatchlists } from "@/src/queries/watchlists";

const watchlistGuideSections: GuideSection[] = [
  {
    id: "boards",
    title: "Create lists",
    description: "Lists help you organize scouting targets by theme or transfer window.",
    steps: [
      "Tap the plus, then enter a clear name and an optional description.",
      "Use separate lists for different age groups or positions.",
      "Tap a tab to open its list.",
    ],
  },
  {
    id: "players",
    title: "Manage players",
    description: "Add, remove, and reorder the players of the open list.",
    steps: [
      "Tap Add players, then search and tick everyone you need.",
      "Tap Edit list, then use the arrows to change the order.",
      "Remove players when priorities change.",
    ],
  },
  {
    id: "maintenance",
    title: "Maintenance",
    description: "Keep lists clean and focused for decision making.",
    steps: [
      "Delete old lists with Edit list.",
      "Keep the number of lists small.",
    ],
  },
];

export default function WatchlistsScreen() {
  const { isAuthenticated, isAuthReady } = useAuth();
  const { data: watchlists } = useWatchlists();
  const [chosenId, setChosenId] = useState("");
  const [showForm, setShowForm] = useState(false);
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
    <ScreenContainer edgeToEdge>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader title="Watchlists">
          <FeatureGuide
            guideId="watchlists"
            title="Watchlists Guide"
            description="Use watchlists to organize player targets and maintain scouting priorities."
            sections={watchlistGuideSections}
            triggerLabel="Watchlists help"
          />
          {watchlists?.length ? (
            <IconButton
              icon={showForm ? "close" : "add"}
              accessibilityLabel={showForm ? "Close new watchlist" : "New watchlist"}
              onPress={() => setShowForm(!showForm)}
            />
          ) : null}
        </ScreenHeader>

        {showForm || watchlists?.length === 0 ? (
          <CreateWatchlistForm
            onCreated={(id) => {
              setChosenId(id);
              setShowForm(false);
            }}
          />
        ) : null}
        <WatchlistBoards selectedId={selectedId} onSelect={setChosenId} />
        <WatchlistPlayers key={selectedId} watchlistId={selectedId} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18, paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
});

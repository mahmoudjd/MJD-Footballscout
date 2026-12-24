import { LoadingSection } from "@/src/components/ui/LoadingState";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { Alert, Keyboard, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { router, Stack } from "expo-router";
import type { SearchBarCommands } from "react-native-screens";
import { PlayerType, SearchPlayerType } from "@/src/data/Types";
import PlayerItem, { PlayerSummary } from "@/src/components/PlayerItem";
import SearchField from "@/src/components/SearchField";
import { convert } from "@/src/convert";
import { searchPlayers } from "@/src/api/players";
import { useAllPlayers, useSavePlayer, useSearchNotice } from "@/src/queries/players";
import { queryKeys } from "@/src/queries/queryKeys";
import { useRefreshOnFocus } from "@/src/queries/useRefreshOnFocus";
import { showError } from "@/src/utils/showError";
import LoadError from "@/src/components/ui/LoadError";
import ScreenContainer from "@/src/components/ui/ScreenContainer";
import { useAuth } from "@/src/context/AuthContext";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";
import FeatureGuide, { GuideSection } from "@/src/components/ui/FeatureGuide";
import AppButton from "@/src/components/ui/AppButton";
import Badge from "@/src/components/ui/Badge";
import Chip from "@/src/components/ui/Chip";
import ListRow from "@/src/components/ui/ListRow";
import ScreenHeader from "@/src/components/nav/ScreenHeader";
import { radius, spacing, typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

// Session-scoped recent server queries (kept in module memory so they survive
// tab switches without persisting to storage).
const recentSearches: string[] = [];
const isIOS = Platform.OS === "ios";
const MAX_RECENT = 5;

function hasPlayerId(player: SearchPlayerType): player is PlayerType {
  return typeof player._id === "string" && player._id.trim().length > 0;
}

function resultKey(player: SearchPlayerType, index: number) {
  if (hasPlayerId(player)) return player._id;
  return `${player.fullName || player.name}-${player.country || "n/a"}-${index}`;
}

const searchGuideSections: GuideSection[] = [
  {
    id: "lookup",
    title: "Search modes",
    description: "Search combines fast local filtering with remote backend lookup.",
    steps: [
      "Typing filters local players instantly.",
      "Server search requires at least 3 characters.",
      "Use clear names for better remote matching.",
    ],
  },
  {
    id: "save",
    title: "Save results",
    description: "New remote players can be saved into your main list.",
    steps: [
      "Tap Add on new results.",
      "You must be logged in to save new players.",
      "Saved players become available across app pages.",
    ],
  },
  {
    id: "next",
    title: "Next actions",
    description: "After saving, continue with deeper scouting.",
    steps: [
      "Open player profile for details and reports.",
      "Add players to watchlists for tracking.",
      "Use compare to rank top candidates.",
    ],
  },
];

export default function SearchScreen() {
  const colors = useColors();
  const { isAuthenticated } = useAuth();
  const { data: players, isLoading: loading, isLoadingError, refetch } = useAllPlayers();
  const { data: searchNotice } = useSearchNotice();
  const savePlayer = useSavePlayer();
  useRefreshOnFocus(queryKeys.allPlayers);
  useRefreshOnFocus(queryKeys.searchNotice);
  const [serverResults, setServerResults] = useState<SearchPlayerType[]>([]);
  const searchBar = useRef<SearchBarCommands>(null);
  const latestQuery = useRef("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [validationMessage, setValidationMessage] = useState("");
  const [showServerResults, setShowServerResults] = useState(false);
  const [savingByKey, setSavingByKey] = useState<Record<string, boolean>>({});
  const [isRemoteSearching, setIsRemoteSearching] = useState(false);
  const [recent, setRecent] = useState<string[]>(recentSearches);

  const localResults = useMemo<SearchPlayerType[]>(() => {
    const term = convert(searchTerm.trim()).toLowerCase();
    if (!term || !players) return [];
    // Search by name only (player name variants), not club/country/position.
    return players.filter(
      (player: PlayerType) =>
        convert(player.name).toLowerCase().includes(term) ||
        convert(player.fullName).toLowerCase().includes(term),
    );
  }, [players, searchTerm]);

  const results = useMemo(() => {
    return showServerResults ? serverResults : localResults;
  }, [showServerResults, serverResults, localResults]);

  const rememberSearch = useCallback((query: string) => {
    const normalized = query.trim();
    if (!normalized) return;
    const next = [normalized, ...recentSearches.filter((item) => item.toLowerCase() !== normalized.toLowerCase())].slice(0, MAX_RECENT);
    recentSearches.length = 0;
    recentSearches.push(...next);
    setRecent(next);
  }, []);

  function handleChange(text: string) {
    setSearchTerm(text);
    setShowServerResults(false);
    // An answer for the old text must not replace what is typed now.
    latestQuery.current = "";
    setIsRemoteSearching(false);
    setValidationMessage("");
  }

  const handleSearch = async () => {
    const query = convert(searchTerm.trim());
    if (query.length < 3) {
      const message = "Please enter at least 3 characters.";
      setValidationMessage(message);
      return;
    }

    latestQuery.current = query;
    try {
      setValidationMessage("");
      setShowServerResults(true);
      setIsRemoteSearching(true);
      const data = await searchPlayers(query);
      if (latestQuery.current !== query) return;
      setServerResults(data);
      rememberSearch(searchTerm.trim());
    } catch (error) {
      console.error(error);
      if (latestQuery.current !== query) return;
      setShowServerResults(false);
      Alert.alert("Error", "Search failed.");
    } finally {
      if (latestQuery.current === query) setIsRemoteSearching(false);
    }
  };

  const handleSaveToList = async (player: SearchPlayerType, index: number) => {
    if (hasPlayerId(player)) return;
    if (!isAuthenticated) {
      router.push({ pathname: "/login", params: { callbackUrl: "/search" } });
      return;
    }

    const key = resultKey(player, index);

    try {
      setSavingByKey((current) => ({ ...current, [key]: true }));
      const saved = await savePlayer(player);

      setServerResults((current) => current.map((item, i) => (i === index ? saved : item)));

      Alert.alert("Success", `${getPlayerDisplayName(saved)} was added to your list.`);
    } catch (error) {
      showError("Error", error);
    } finally {
      setSavingByKey((current) => ({ ...current, [key]: false }));
    }
  };

  const searchOnline = () => {
    // The native field does not listen to Keyboard.dismiss().
    if (isIOS) searchBar.current?.blur();
    else Keyboard.dismiss();
    void handleSearch();
  };

  const resultCount = results.length;
  const showSuggestions = !searchTerm.trim() && !loading;

  return (
    <ScreenContainer edgeToEdge withTopInset={!isIOS} style={styles.screen}>
      <ScreenHeader title="Search">
        <FeatureGuide
          guideId="search"
          title="Search Guide"
          description="Use this guide to run effective search and save new players to your scouting list."
          sections={searchGuideSections}
          triggerLabel="Search help"
        />
      </ScreenHeader>

      {isIOS ? (
        // The system search field: the search tab opens it, and it closes the keyboard by itself.
        <Stack.Screen
          options={{
            headerSearchBarOptions: {
              ref: searchBar,
              placeholder: "Search by player name",
              autoCapitalize: "none",
              hideWhenScrolling: false,
              hideNavigationBar: false,
              obscureBackground: false,
              tintColor: colors.tint,
              onChangeText: ({ nativeEvent }) => handleChange(nativeEvent.text),
              onCancelButtonPress: () => handleChange(""),
              onSearchButtonPress: () => void handleSearch(),
            },
          }}
        />
      ) : (
        <SearchField
          value={searchTerm}
          loading={isRemoteSearching}
          autoFocus
          handleChange={handleChange}
          handleSearch={handleSearch}
        />
      )}

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={styles.results}
        contentContainerStyle={styles.resultsContent}
        showsVerticalScrollIndicator={false}
      >
        {searchNotice ? (
          <Text style={[styles.notice, { color: colors.amber, backgroundColor: colors.amberSoft }]}>{searchNotice}</Text>
        ) : null}
        {validationMessage ? (
          <Text accessibilityRole="alert" style={[styles.notice, { color: colors.danger, backgroundColor: colors.dangerSoft }]}>
            {validationMessage}
          </Text>
        ) : null}

        {loading || isRemoteSearching ? (
          <LoadingSection label="Searching players" rows={4} />
        ) : isLoadingError && !showServerResults ? (
          <LoadError message="Players could not be loaded." onRetry={refetch} />
        ) : showSuggestions ? (
          recent.length > 0 ? (
            <View style={styles.recent}>
              <Text accessibilityRole="header" style={[typography.h2, { color: colors.text }]}>Recent</Text>
              <View style={styles.chips}>
                {recent.map((term) => (
                  <Chip
                    key={term}
                    label={term}
                    accessibilityLabel={`Search ${term} again`}
                    onPress={() => {
                      searchBar.current?.setText(term);
                      handleChange(term);
                    }}
                  />
                ))}
              </View>
            </View>
          ) : (
            <Text style={{ color: colors.notification }}>
              Type a name to find your saved players or search online for new ones.
            </Text>
          )
        ) : (
          <>
            <View style={styles.resultsHeader}>
              <Text accessibilityRole="header" style={[typography.h2, { color: colors.text }]}>
                {`${showServerResults ? "Online results" : "Saved players"} · ${resultCount}`}
              </Text>
              {showServerResults || resultCount === 0 ? null : (
                <Pressable accessibilityRole="button" style={styles.online} onPress={searchOnline}>
                  <Text style={[typography.label, { color: colors.tint }]}>Search online</Text>
                </Pressable>
              )}
            </View>
            {resultCount > 0 ? null : showServerResults ? (
              <Text style={{ color: colors.notification }}>
                No players found. Try a different spelling or a shorter name.
              </Text>
            ) : (
              <>
                <Text style={{ color: colors.notification }}>None of your saved players has this name.</Text>
                <AppButton label="Search online" icon="search" style={styles.onlineButton} onPress={searchOnline} />
              </>
            )}
            {results.map((player, index) => {
              const key = resultKey(player, index);
              const last = index === resultCount - 1;
              if (hasPlayerId(player)) return <PlayerItem key={key} player={player} last={last} />;
              const isSaving = Boolean(savingByKey[key]);
              return (
                <ListRow key={key} last={last}>
                  <PlayerSummary player={player} />
                  <Badge>{player.legend ? "Legend" : "New"}</Badge>
                  {/* The view centres the button in the row. */}
                  <View>
                    <AppButton
                      label="Add"
                      size="sm"
                      fullWidth={false}
                      loading={isSaving}
                      accessibilityLabel={`Add ${getPlayerDisplayName(player)} to your list`}
                      onPress={() => handleSaveToList(player, index)}
                    />
                  </View>
                </ListRow>
              );
            })}
          </>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: spacing.lg, gap: spacing.md },
  results: { flex: 1, marginHorizontal: -spacing.lg },
  resultsContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  notice: { overflow: "hidden", borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md, lineHeight: 20 },
  resultsHeader: { flexDirection: "row", alignItems: "center", minHeight: 44, justifyContent: "space-between" },
  online: { minHeight: 44, justifyContent: "center" },
  onlineButton: { marginTop: spacing.lg },
  recent: { gap: spacing.md, paddingTop: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});

import Skeleton from "@/src/components/ui/Skeleton";
import React, { useCallback, useContext, useMemo, useState } from "react";
import { router, useNavigation } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  RefreshControl,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Filter from "../components/Filter";
import { AdvancedPlayersFilters, AdvancedSortBy, AdvancedSortOrder, PlayerType } from "../data/Types";
import Colors from "../constants/Colors";
import { AppContext } from "../context/AppContext";
import Pagination from "../components/Pagination";
import { useAuth } from "../context/AuthContext";
import {
  useAllPlayers,
  usePlayerPage,
  useRefreshPlayerLists,
  useUpdateAllPlayers,
} from "@/src/queries/players";
import { queryKeys } from "@/src/queries/queryKeys";
import { useRefreshOnFocus } from "@/src/queries/useRefreshOnFocus";
import { showError } from "@/src/utils/showError";
import PlayerItem from "@/src/components/PlayerItem";
import AppSelect from "@/src/components/ui/AppSelect";
import FeatureGuide, { GuideSection } from "@/src/components/ui/FeatureGuide";
import PageHeaderCard from "@/src/components/ui/PageHeaderCard";
import { PlayerListEmptyState, PlayerListSkeleton } from "@/src/components/PlayerListStates";

type SortByOption = AdvancedSortBy | "";
type SortOrderOption = AdvancedSortOrder | "";
type AgeGroup = "" | "<20" | "20-30" | "30-40" | ">40";

const playerFiltersGuideSections: GuideSection[] = [
  {
    id: "filters",
    title: "Filter and sort",
    description: "Use quick filters to narrow down long player lists.",
    steps: [
      "Combine position, age, country, and market value filters.",
      "Switch sort by ELO, age, value, or name.",
      "Use Reset to return to full list.",
    ],
  },
  {
    id: "pagination",
    title: "Pagination",
    description: "Adjust visible rows for faster scanning.",
    steps: [
      "Change items per page from select dropdown.",
      "Use Prev and Next to navigate result pages.",
      "Wait for Updating page indicator before next action.",
    ],
  },
  {
    id: "roles",
    title: "Role-based actions",
    description: "Admin and user roles have different capabilities.",
    steps: [
      "All users can search, filter, and open profiles.",
      "Only admins can run update-all action from top bar.",
      "Delete action remains admin-only on player profile.",
    ],
  },
];

function parseNumberInput(value: string) {
  const normalized = value.trim();
  if (!normalized) return undefined;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeAgeRange(selectedAgeGroup: AgeGroup, minAgeInput: string, maxAgeInput: string) {
  let ageGroupMin: number | undefined;
  let ageGroupMax: number | undefined;

  if (selectedAgeGroup === "<20") ageGroupMax = 19;
  if (selectedAgeGroup === "20-30") {
    ageGroupMin = 20;
    ageGroupMax = 30;
  }
  if (selectedAgeGroup === "30-40") {
    ageGroupMin = 31;
    ageGroupMax = 40;
  }
  if (selectedAgeGroup === ">40") ageGroupMin = 41;

  const customMin = parseNumberInput(minAgeInput);
  const customMax = parseNumberInput(maxAgeInput);

  const minCandidates = [ageGroupMin, customMin].filter((value): value is number => typeof value === "number");
  const maxCandidates = [ageGroupMax, customMax].filter((value): value is number => typeof value === "number");

  const minAge = minCandidates.length > 0 ? Math.max(...minCandidates) : undefined;
  const maxAge = maxCandidates.length > 0 ? Math.min(...maxCandidates) : undefined;

  return { minAge, maxAge };
}

export default function PlayerList() {
  const navigation = useNavigation();
  const { isDark } = useContext(AppContext);
  const { isAdmin } = useAuth();

  const [showPageLoadingIndicator, setShowPageLoadingIndicator] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [elemsPerPage, setElemsPerPage] = useState(10);

  const [selectedPosition, setSelectedPosition] = useState("");
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<AgeGroup>("");
  const [selectedNationality, setSelectedNationality] = useState("");
  const [clubQuery, setClubQuery] = useState("");
  const [minAge, setMinAge] = useState("");
  const [maxAge, setMaxAge] = useState("");
  const [minValue, setMinValue] = useState("");
  const [maxValue, setMaxValue] = useState("");
  const [sortBy, setSortBy] = useState<SortByOption>("");
  const [sortOrder, setSortOrder] = useState<SortOrderOption>("");

  const ageRange = normalizeAgeRange(selectedAgeGroup, minAge, maxAge);
  const valueRange = { minValue: parseNumberInput(minValue), maxValue: parseNumberInput(maxValue) };
  const isRangeInvalid =
    (ageRange.minAge ?? -Infinity) > (ageRange.maxAge ?? Infinity) ||
    (valueRange.minValue ?? -Infinity) > (valueRange.maxValue ?? Infinity);
  const filters: AdvancedPlayersFilters = {
    position: selectedPosition || undefined,
    country: selectedNationality || undefined,
    club: clubQuery || undefined,
    ...ageRange,
    ...valueRange,
    sortBy: sortBy || undefined,
    order: sortOrder || undefined,
    limit: elemsPerPage,
    offset: (currentPage - 1) * elemsPerPage,
  };

  const page = usePlayerPage(isRangeInvalid ? null : filters);
  const { data: allPlayers } = useAllPlayers();
  const { mutate: updateAllPlayers, isPending: isUpdatingAll } = useUpdateAllPlayers();
  const refreshLists = useRefreshPlayerLists();
  useRefreshOnFocus(queryKeys.playerLists);

  const players = isRangeInvalid ? [] : (page.data?.items ?? []);
  const totalPlayers = isRangeInvalid ? 0 : (page.data?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalPlayers / elemsPerPage));
  const loading = page.isLoading;
  const isPageLoading = !isRangeInvalid && page.isPlaceholderData;
  const errorMessage = isRangeInvalid
    ? "Filter range is invalid."
    : page.isLoadingError
      ? "Error: failed to fetch players."
      : "";

  const nationalities = useMemo(
    () =>
      [...new Set(allPlayers?.map((player) => (player.country || "").trim()).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b))
        .map((country) => ({ label: country, value: country })),
    [allPlayers],
  );

  React.useEffect(() => {
    if (!isPageLoading) {
      setShowPageLoadingIndicator(false);
      return;
    }

    const timeout = setTimeout(() => {
      setShowPageLoadingIndicator(true);
    }, 180);

    return () => {
      clearTimeout(timeout);
    };
  }, [isPageLoading]);

  const confirmUpdateAll = useCallback(
    () =>
      Alert.alert("Update all players", "Do you really want to reload all players?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Update",
          style: "default",
          onPress: () =>
            updateAllPlayers(undefined, {
              onSuccess: ({ message }) =>
                Alert.alert("Success", message || "All players were updated."),
              onError: (error) => showError("Error", error),
            }),
        },
      ]),
    [updateAllPlayers],
  );

  const resetFilters = useCallback(() => {
    setSelectedPosition("");
    setSelectedAgeGroup("");
    setSelectedNationality("");
    setClubQuery("");
    setMinAge("");
    setMaxAge("");
    setMinValue("");
    setMaxValue("");
    setSortBy("");
    setSortOrder("");
    setCurrentPage(1);
  }, []);

  const refreshPlayers = useCallback(async () => {
    setIsRefreshing(true);
    await refreshLists();
    setIsRefreshing(false);
  }, [refreshLists]);

  const renderPlayerOfPage = useCallback((page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  }, [totalPages]);

  const renderPlayer = useCallback(({ item }: { item: PlayerType }) => <PlayerItem player={item} />, []);

  const pageSizeOptions = useMemo(
    () => [
      { label: "5", value: "5" },
      { label: "10", value: "10" },
      { label: "25", value: "25" },
    ],
    [],
  );

  React.useEffect(() => {
    const headerIconColor = Colors[isDark ? "dark" : "light"].text;

    navigation.setOptions({
      headerRight: () => (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginRight: 8 }}>
          {isAdmin ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Update all players"
              accessibilityState={{ disabled: isUpdatingAll }}
              disabled={isUpdatingAll}
              hitSlop={10}
              onPress={confirmUpdateAll}
            >
              <Ionicons name="cloud-download-outline" size={24} color={headerIconColor} />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh players"
            hitSlop={10}
            onPress={refreshPlayers}
          >
            <Text>
              <Ionicons name="refresh" size={24} color={headerIconColor} />
            </Text>
          </Pressable>
        </View>
      ),
    });
  }, [navigation, confirmUpdateAll, isAdmin, isUpdatingAll, isDark, refreshPlayers]);

  return (
    <FlatList
      data={players}
      renderItem={renderPlayer}
      keyExtractor={(player) => player._id}
      contentInsetAdjustmentBehavior="automatic"
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={8}
      maxToRenderPerBatch={8}
      windowSize={7}
      removeClippedSubviews
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={refreshPlayers}
          tintColor={Colors[isDark ? "dark" : "light"].tint}
          colors={[Colors[isDark ? "dark" : "light"].tint]}
        />
      }
      ListHeaderComponent={(
        <>
          <PageHeaderCard
        icon="people-outline"
        title="Player Directory"
        subtitle={`${
          totalPlayers
        } result${totalPlayers === 1 ? "" : "s"} in the current filtered dataset.`}
        style={styles.pageHeader}
      >
        <View style={styles.headerActionsRow}>
          <View
            style={[
              styles.countBadge,
              {
                borderColor: Colors[isDark ? "dark" : "light"].border,
                backgroundColor: isDark ? "rgba(201,226,101,0.11)" : "rgba(215,255,69,0.24)",
              },
            ]}
          >
            <Ionicons name="funnel-outline" size={12} color={Colors[isDark ? "dark" : "light"].tint} />
            <Text style={[styles.countBadgeText, { color: Colors[isDark ? "dark" : "light"].text }]}>
              Active filters supported
            </Text>
          </View>
        </View>
        <FeatureGuide
          guideId="players-filters"
          title="Players Guide"
          description="Learn how to filter, sort, and manage players efficiently."
          sections={playerFiltersGuideSections}
          triggerLabel="Filter help"
        />
          </PageHeaderCard>

          <Pressable
            accessibilityRole="search"
            accessibilityLabel="Search players or add new ones"
            onPress={() => router.push("/search")}
            style={({ pressed }) => [
              styles.searchEntry,
              {
                borderColor: Colors[isDark ? "dark" : "light"].border,
                backgroundColor: Colors[isDark ? "dark" : "light"].card,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons name="search" size={18} color={Colors[isDark ? "dark" : "light"].notification} />
            <Text style={[styles.searchEntryText, { color: Colors[isDark ? "dark" : "light"].notification }]}>
              Search players or add new…
            </Text>
            <View
              style={[
                styles.searchEntryBadge,
                { backgroundColor: isDark ? "rgba(201,226,101,0.14)" : "rgba(215,255,69,0.30)" },
              ]}
            >
              <Ionicons name="add" size={15} color={Colors[isDark ? "dark" : "light"].tint} />
            </View>
          </Pressable>

          <Filter
        nationalities={nationalities}
        selectedPosition={selectedPosition}
        selectedAgeGroup={selectedAgeGroup}
        selectedNationality={selectedNationality}
        clubQuery={clubQuery}
        minAge={minAge}
        maxAge={maxAge}
        minValue={minValue}
        maxValue={maxValue}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onPositionChange={(value) => {
          setSelectedPosition(value);
          setCurrentPage(1);
        }}
        onAgeGroupChange={(value) => {
          setSelectedAgeGroup(value);
          setCurrentPage(1);
        }}
        onNationalityChange={(value) => {
          setSelectedNationality(value);
          setCurrentPage(1);
        }}
        onClubQueryChange={(value) => {
          setClubQuery(value);
          setCurrentPage(1);
        }}
        onMinAgeChange={(value) => {
          setMinAge(value);
          setCurrentPage(1);
        }}
        onMaxAgeChange={(value) => {
          setMaxAge(value);
          setCurrentPage(1);
        }}
        onMinValueChange={(value) => {
          setMinValue(value);
          setCurrentPage(1);
        }}
        onMaxValueChange={(value) => {
          setMaxValue(value);
          setCurrentPage(1);
        }}
        onSortByChange={(value) => {
          setSortBy(value);
          setCurrentPage(1);
        }}
        onSortOrderChange={(value) => {
          setSortOrder(value as SortOrderOption);
          setCurrentPage(1);
        }}
        onReset={resetFilters}
          />

          <View
        style={[
          styles.pageSizeRow,
          {
            borderColor: Colors[isDark ? "dark" : "light"].border,
            backgroundColor: Colors[isDark ? "dark" : "light"].card,
          },
        ]}
      >
        <Text style={{ color: Colors[isDark ? "dark" : "light"].notification, fontSize: 12, fontWeight: "600" }}>
          Items per page
        </Text>
        <AppSelect
          icon="list-outline"
          compact
          style={styles.pageSizeSelect}
          placeholder="Items"
          options={pageSizeOptions}
          value={String(elemsPerPage)}
          disabled={loading || isPageLoading}
          onChange={(value) => {
            const parsed = Number(value);
            if (parsed === 5 || parsed === 10 || parsed === 25) {
              setElemsPerPage(parsed);
              setCurrentPage(1);
            }
          }}
        />
          </View>

          {showPageLoadingIndicator ? (
            <View accessible accessibilityLabel="Updating page" accessibilityRole="progressbar" style={styles.pageLoadingRow}>
              <Skeleton height={4} />
            </View>
          ) : null}

          {!loading && !errorMessage && players.length > 0 ? <View style={styles.playerTable}>
            <View style={styles.tableHeading}>
              <Text style={[styles.tableTitle, { color: Colors[isDark ? "dark" : "light"].text }]}>Players</Text>
              <Text style={[styles.tableCount, { color: Colors[isDark ? "dark" : "light"].notification }]}>Page {currentPage} · {players.length} rows</Text>
            </View>
          </View> : null}
        </>
      )}
      ListEmptyComponent={
        loading ? (
          <PlayerListSkeleton />
        ) : (
          <PlayerListEmptyState
            error={errorMessage || undefined}
            onAction={page.isLoadingError ? refreshPlayers : resetFilters}
          />
        )
      }
      ListFooterComponent={players.length > 0 && !errorMessage ? (
        <Pagination
            renderPlayerOfPage={renderPlayerOfPage}
            totalPages={totalPages}
            currentPage={currentPage}
            isLoading={isPageLoading}
          />
      ) : undefined}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    flex: 1,
  },
  content: {
    paddingHorizontal: 8,
    paddingBottom: 28,
  },
  pageHeader: {
    marginBottom: 8,
  },
  searchEntry: {
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 8,
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  searchEntryText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  searchEntryBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  headerActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  countBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 5,
  },
  countBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  pageSizeRow: {
    marginTop: 7,
    marginBottom: 7,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pageSizeSelect: {
    maxWidth: 120,
    minWidth: 96,
    flex: 0,
  },
  pageLoadingRow: {
    marginTop: 6,
    marginBottom: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  playerTable: {
    width: "100%",
    marginTop: 5,
  },
  tableHeading: {
    minHeight: 42,
    paddingHorizontal: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tableTitle: {
    fontSize: 18,
    fontWeight: "900",
  },
  tableCount: {
    fontSize: 11,
    fontWeight: "700",
  },
});

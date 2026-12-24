import Skeleton from "@/src/components/ui/Skeleton";
import React, { useCallback, useMemo, useState } from "react";
import { router } from "expo-router";
import { View, StyleSheet, Pressable, FlatList, RefreshControl, ScrollView, Alert } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import Filter, { getActiveFilters, noFilters, sortLabel, type PlayerFilters } from "../components/Filter";
import { AdvancedPlayersFilters, PlayerType } from "../data/Types";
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
import Chip from "@/src/components/ui/Chip";
import IconButton from "@/src/components/ui/IconButton";
import { radius, spacing, typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";
import FeatureGuide, { GuideSection } from "@/src/components/ui/FeatureGuide";
import ScreenHeader from "@/src/components/nav/ScreenHeader";
import { PlayerListEmptyState, PlayerListSkeleton } from "@/src/components/PlayerListStates";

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
      "Set the players per page in the filters.",
      "Use Prev and Next to navigate result pages.",
      "Pull down to refresh the list.",
    ],
  },
  {
    id: "roles",
    title: "Role-based actions",
    description: "Admin and user roles have different capabilities.",
    steps: [
      "All users can search, filter, and open profiles.",
      "Only admins can update all players from the top of the list.",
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

export default function PlayerList() {
  const colors = useColors();
  const { isAdmin } = useAuth();

  const [showPageLoadingIndicator, setShowPageLoadingIndicator] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [elemsPerPage, setElemsPerPage] = useState(10);

  const [filters, setFilters] = useState<PlayerFilters>(noFilters);
  const [showFilters, setShowFilters] = useState(false);

  const minAge = parseNumberInput(filters.minAge);
  const maxAge = parseNumberInput(filters.maxAge);
  const minValue = parseNumberInput(filters.minValue);
  const maxValue = parseNumberInput(filters.maxValue);
  const isRangeInvalid =
    (minAge ?? -Infinity) > (maxAge ?? Infinity) || (minValue ?? -Infinity) > (maxValue ?? Infinity);
  const query: AdvancedPlayersFilters = {
    position: filters.position || undefined,
    country: filters.country || undefined,
    club: filters.club || undefined,
    minAge,
    maxAge,
    minValue,
    maxValue,
    sortBy: filters.sortBy || undefined,
    order: filters.order || undefined,
    limit: elemsPerPage,
    offset: (currentPage - 1) * elemsPerPage,
  };

  const page = usePlayerPage(isRangeInvalid ? null : query);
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

  const changeFilters = useCallback((changes: Partial<PlayerFilters>) => {
    setFilters((current) => ({ ...current, ...changes }));
    setCurrentPage(1);
  }, []);
  const resetFilters = useCallback(() => changeFilters(noFilters), [changeFilters]);

  const refreshPlayers = useCallback(async () => {
    setIsRefreshing(true);
    await refreshLists();
    setIsRefreshing(false);
  }, [refreshLists]);

  const renderPlayerOfPage = useCallback((page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  }, [totalPages]);

  const renderPlayer = useCallback(
    ({ item, index }: { item: PlayerType; index: number }) => (
      <PlayerItem player={item} last={index === players.length - 1} />
    ),
    [players.length],
  );

  const activeFilters = getActiveFilters(filters);

  return (
    <>
      <FlatList
        data={players}
        renderItem={renderPlayer}
        keyExtractor={(player) => player._id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshPlayers}
            tintColor={colors.tint}
            colors={[colors.tint]}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="Players">
              {isAdmin ? (
                <IconButton
                  icon="cloud-download-outline"
                  accessibilityLabel="Update all players"
                  accessibilityState={{ disabled: isUpdatingAll }}
                  disabled={isUpdatingAll}
                  onPress={confirmUpdateAll}
                />
              ) : null}
              <FeatureGuide
                guideId="players-filters"
                title="Players Guide"
                description="Learn how to filter, sort, and manage players efficiently."
                sections={playerFiltersGuideSections}
                triggerLabel="Filter help"
              />
            </ScreenHeader>

            <Pressable
              accessibilityRole="search"
              accessibilityLabel="Search or add players"
              onPress={() => router.push("/search")}
              style={({ pressed }) => [
                styles.search,
                { backgroundColor: colors.surfaceSoft, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Ionicons name="search" size={19} color={colors.notification} />
              <Text style={[styles.searchText, { color: colors.notification }]}>Search or add players</Text>
            </Pressable>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipBar}
              contentContainerStyle={styles.chips}
            >
              <Chip
                icon="options-outline"
                label={activeFilters.length ? `Filters · ${activeFilters.length}` : "Filters"}
                onPress={() => setShowFilters(true)}
              />
              {activeFilters.map(({ label, reset }) => (
                <Chip
                  key={label}
                  active
                  label={label}
                  trailingIcon="close"
                  accessibilityLabel={`Remove filter ${label}`}
                  onPress={() => changeFilters(reset)}
                />
              ))}
              <Chip
                icon="swap-vertical-outline"
                label={sortLabel(filters)}
                accessibilityLabel={`${sortLabel(filters)}, change sorting`}
                onPress={() => setShowFilters(true)}
              />
            </ScrollView>

            {showPageLoadingIndicator ? (
              <View accessible accessibilityLabel="Updating page" accessibilityRole="progressbar">
                <Skeleton height={4} />
              </View>
            ) : null}

            {!loading && !errorMessage && players.length > 0 ? (
              <View style={styles.count}>
                <Text style={[typography.small, { color: colors.notification }]}>
                  {totalPlayers.toLocaleString("en-GB")} player{totalPlayers === 1 ? "" : "s"}
                </Text>
                <Text style={[typography.small, { color: colors.notification }]}>
                  Page {currentPage} of {totalPages}
                </Text>
              </View>
            ) : null}
          </View>
        }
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
        ListFooterComponent={
          players.length > 0 && !errorMessage ? (
            <Pagination
              renderPlayerOfPage={renderPlayerOfPage}
              totalPages={totalPages}
              currentPage={currentPage}
              isLoading={isPageLoading}
            />
          ) : undefined
        }
      />
      <Filter
        visible={showFilters}
        filters={filters}
        nationalities={nationalities}
        pageSize={elemsPerPage}
        total={errorMessage ? undefined : totalPlayers}
        error={isRangeInvalid ? errorMessage : undefined}
        onChange={changeFilters}
        onPageSizeChange={(size) => {
          setElemsPerPage(size);
          setCurrentPage(1);
        }}
        onReset={resetFilters}
        onClose={() => setShowFilters(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: 28 },
  header: { gap: 14, paddingBottom: spacing.xs },
  search: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderRadius: radius.md,
    paddingHorizontal: 14,
  },
  searchText: { fontSize: 16 },
  chipBar: { marginHorizontal: -spacing.lg },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  count: { flexDirection: "row", justifyContent: "space-between" },
});

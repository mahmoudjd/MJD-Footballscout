import React, { useMemo } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import AppButton from "@/src/components/ui/AppButton";
import LoadError from "@/src/components/ui/LoadError";
import { PlayerSummary } from "@/src/components/PlayerItem";
import Chip from "@/src/components/ui/Chip";
import Field from "@/src/components/ui/Field";
import ListRow from "@/src/components/ui/ListRow";
import { spacing, typography } from "@/src/constants/Theme";
import type { PlayerType } from "@/src/data/Types";
import { getPlayerDisplayName, positionCode } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";

const PAGE_SIZE = 40;
export type CandidateFilter = { search: string; limit: number };
export const initialCandidateFilter: CandidateFilter = { search: "", limit: PAGE_SIZE };

type Props = {
  players: PlayerType[];
  loadFailed: boolean;
  onRetry: () => unknown;
  selectedIds: string[];
  /** Kept outside so that it survives a look at the results. */
  filter: CandidateFilter;
  setFilter: (filter: CandidateFilter) => void;
  onToggle: (playerId: string) => void;
  onCompare: (ids: string[] | "all") => void;
  onClear: () => void;
};

export default function CompareSelection({
  players,
  loadFailed,
  onRetry,
  selectedIds,
  filter,
  setFilter,
  onToggle,
  onCompare,
  onClear,
}: Props) {
  const colors = useColors();

  const matches = useMemo(() => {
    const term = filter.search.trim().toLowerCase();
    if (!term) return players;
    return players.filter((player) =>
      `${getPlayerDisplayName(player)} ${player.name} ${player.fullName} ${player.currentClub} ${player.country} ${player.position}`
        .toLowerCase()
        .includes(term),
    );
  }, [players, filter.search]);

  // "Compare all" selects everyone; more than a handful of chips helps nobody.
  const preview = selectedIds
    .slice(0, 8)
    .flatMap((id) => players.find((player) => player._id === id) ?? []);
  const shown = matches.slice(0, filter.limit);

  return (
    <>
      <Field
        value={filter.search}
        onChangeText={(search) => setFilter({ search, limit: PAGE_SIZE })}
        placeholder="Search by name, club, country, position"
        autoCorrect={false}
        clearButtonMode="while-editing"
      />

      {preview.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.chipBar}
          contentContainerStyle={styles.chips}
        >
          {preview.map((player) => (
            <Chip
              key={player._id}
              active
              label={getPlayerDisplayName(player)}
              trailingIcon="close"
              accessibilityLabel={`Remove ${getPlayerDisplayName(player)}`}
              onPress={() => onToggle(player._id)}
            />
          ))}
          <Chip label={`Clear ${selectedIds.length}`} onPress={onClear} />
        </ScrollView>
      ) : null}

      <View style={styles.actions}>
        <AppButton
          label="Compare selected"
          size="md"
          fullWidth={false}
          grow
          disabled={selectedIds.length < 2}
          onPress={() => onCompare(selectedIds)}
        />
        <AppButton
          label={`Compare all ${players.length}`}
          variant="ghost"
          size="md"
          fullWidth={false}
          disabled={players.length < 2}
          onPress={() => onCompare("all")}
        />
      </View>

      {loadFailed ? (
        <LoadError message="Players could not be loaded." onRetry={onRetry} />
      ) : (
        <FlatList
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          data={shown}
          keyExtractor={(item) => item._id}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          renderItem={({ item, index }) => {
            const selected = selectedIds.includes(item._id);
            return (
              <ListRow
                last={index === shown.length - 1}
                accessibilityState={{ selected }}
                accessibilityLabel={getPlayerDisplayName(item)}
                onPress={() => onToggle(item._id)}
              >
                <PlayerSummary player={item} />
                <Text style={[typography.small, { color: colors.notification }]}>{positionCode(item.position)}</Text>
                <Ionicons
                  name={selected ? "checkmark-circle" : "ellipse-outline"}
                  size={24}
                  color={selected ? colors.tint : colors.notification}
                />
              </ListRow>
            );
          }}
          ListFooterComponent={
            matches.length > filter.limit ? (
              <AppButton
                label="Show more players"
                variant="ghost"
                onPress={() => setFilter({ ...filter, limit: filter.limit + PAGE_SIZE })}
              />
            ) : undefined
          }
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  chipBar: { flexGrow: 0, flexShrink: 0, marginHorizontal: -spacing.lg },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  actions: { flexDirection: "row", gap: 10 },
  list: { marginHorizontal: -spacing.lg },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
});

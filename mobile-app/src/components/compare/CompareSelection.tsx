import React, { useContext, useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AppButton from "@/src/components/ui/AppButton";
import LoadError from "@/src/components/ui/LoadError";
import PressableScale from "@/src/components/ui/PressableScale";
import Colors from "@/src/constants/Colors";
import { accentSoft, accentSoftText, onTint, radius, spacing } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import type { PlayerType } from "@/src/data/Types";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";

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
  isComparing: boolean;
  /** The selection differs from the players that were compared last. */
  isDirty: boolean;
  canClear: boolean;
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
  isComparing,
  isDirty,
  canClear,
  onToggle,
  onCompare,
  onClear,
}: Props) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const onTintColor = onTint(isDark);

  const matches = useMemo(() => {
    const term = filter.search.trim().toLowerCase();
    if (!term) return players;
    return players.filter((player) =>
      `${getPlayerDisplayName(player)} ${player.name} ${player.fullName} ${player.currentClub} ${player.country} ${player.position}`
        .toLowerCase()
        .includes(term),
    );
  }, [players, filter.search]);

  const preview = selectedIds
    .slice(0, 8)
    .flatMap((id) => players.find((player) => player._id === id) ?? []);
  const overflow = Math.max(0, selectedIds.length - preview.length);

  return (
    <>
      <View style={styles.actionRow}>
        <AppButton
          label="Compare selected"
          icon="git-compare"
          size="md"
          fullWidth={false}
          style={styles.actionPrimary}
          loading={isComparing}
          disabled={selectedIds.length < 2 || isComparing || !isDirty}
          onPress={() => onCompare(selectedIds)}
        />
        <AppButton
          label={`Compare all (${players.length})`}
          variant="ghost"
          size="md"
          fullWidth={false}
          disabled={isComparing}
          onPress={() => onCompare("all")}
        />
        <AppButton
          label="Clear"
          variant="ghost"
          size="md"
          fullWidth={false}
          disabled={!canClear}
          onPress={onClear}
        />
      </View>

      <TextInput
        value={filter.search}
        onChangeText={(search) => setFilter({ search, limit: PAGE_SIZE })}
        placeholder="Search by name, club, country, position"
        placeholderTextColor={colors.notification}
        style={[
          styles.searchInput,
          {
            color: colors.text,
            borderColor: colors.border,
            backgroundColor: colors.card,
          },
        ]}
      />

      <View
        style={[
          styles.selectedPreview,
          {
            borderColor: colors.border,
            backgroundColor: colors.card,
          },
        ]}
      >
        <Text style={{ color: colors.text, fontWeight: "700" }}>
          {selectedIds.length} selected
        </Text>
        {preview.length > 0 ? (
          <View style={styles.selectedChipsRow}>
            {preview.map((player) => (
              <View
                key={player._id}
                style={[styles.selectedChip, { backgroundColor: accentSoft(isDark) }]}
              >
                <Text style={[styles.selectedChipText, { color: accentSoftText(isDark) }]}>
                  {getPlayerDisplayName(player)}
                </Text>
              </View>
            ))}
            {overflow > 0 ? (
              <View style={[styles.selectedChip, { backgroundColor: colors.surfaceSoft }]}>
                <Text style={[styles.selectedChipText, { color: colors.notification }]}>
                  +{overflow} more
                </Text>
              </View>
            ) : null}
          </View>
        ) : (
          <Text style={{ color: colors.notification, marginTop: 4 }}>
            No players selected
          </Text>
        )}
      </View>

      {loadFailed ? (
        <LoadError message="Players could not be loaded." onRetry={onRetry} />
      ) : (
        <FlatList
          contentInsetAdjustmentBehavior="automatic"
          data={matches.slice(0, filter.limit)}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => {
            const selected = selectedIds.includes(item._id);
            return (
              <PressableScale
                scaleTo={0.98}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={getPlayerDisplayName(item)}
                onPress={() => onToggle(item._id)}
                style={[
                  styles.playerRow,
                    {
                      borderColor: selected ? colors.tint : colors.border,
                      backgroundColor: selected
                        ? isDark
                          ? "rgba(215,255,69,0.10)"
                          : "rgba(215,255,69,0.24)"
                        : colors.card,
                    },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: "800", fontSize: 15 }}>
                    {getPlayerDisplayName(item)}
                  </Text>
                  <Text style={{ color: colors.notification, fontSize: 12 }}>
                    {item.currentClub || item.country} • {item.position}
                  </Text>
                </View>
                <View
                  style={[
                    styles.selectPill,
                    selected
                      ? { backgroundColor: colors.tint, borderColor: colors.tint }
                      : { backgroundColor: "transparent", borderColor: colors.tint },
                  ]}
                >
                  {selected ? <Ionicons name="checkmark" size={13} color={onTintColor} /> : null}
                  <Text style={{ color: selected ? onTintColor : colors.tint, fontWeight: "800", fontSize: 12 }}>
                    {selected ? "Added" : "Add"}
                  </Text>
                </View>
              </PressableScale>
            );
          }}
          ListFooterComponent={
            matches.length > filter.limit ? (
              <Pressable
                onPress={() => setFilter({ ...filter, limit: filter.limit + PAGE_SIZE })}
                style={styles.loadMore}
              >
                <Text style={{ color: colors.tint, fontWeight: "700" }}>Show more players</Text>
              </Pressable>
            ) : undefined
          }
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: 10,
  },
  actionPrimary: {
    flexGrow: 1,
  },
  selectPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  selectedPreview: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  selectedChipsRow: {
    marginTop: 6,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  selectedChip: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  selectedChipText: {
    fontSize: 12,
    fontWeight: "700",
  },
  playerRow: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  loadMore: {
    alignItems: "center",
    paddingVertical: 10,
  },
});

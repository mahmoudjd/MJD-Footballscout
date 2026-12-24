import React, { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import PlayerItem, { PlayerSummary } from "@/src/components/PlayerItem";
import PlayerPicker from "@/src/components/PlayerPicker";
import AppButton from "@/src/components/ui/AppButton";
import IconButton from "@/src/components/ui/IconButton";
import ListRow from "@/src/components/ui/ListRow";
import LoadError from "@/src/components/ui/LoadError";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import { Text } from "@/src/components/ui/Text";
import { numeric, typography } from "@/src/constants/Theme";
import { useWatchlist, useWatchlistMutations } from "@/src/queries/watchlists";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";
import { showError } from "@/src/utils/showError";
import { useColors } from "@/src/utils/useColors";

export default function WatchlistPlayers({ watchlistId }: { watchlistId: string }) {
  const colors = useColors();
  const query = useWatchlist(watchlistId);
  const watchlist = query.data;
  const mutations = useWatchlistMutations();
  const [isEditing, setIsEditing] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const takenIds = useMemo(() => new Set(watchlist?.playerIds), [watchlist?.playerIds]);
  const isMutating =
    mutations.remove.isPending || mutations.removePlayer.isPending || mutations.reorder.isPending;
  const onError = (error: unknown) => showError("Error", error);

  const confirmDelete = () =>
    Alert.alert("Delete watchlist", "Are you sure you want to delete this watchlist?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => mutations.remove.mutate(watchlistId, { onError }),
      },
    ]);

  const removePlayer = (playerId: string) =>
    mutations.removePlayer.mutate({ watchlistId, playerId }, { onError });

  // By id, because `playerIds` can hold players that no longer exist.
  const swap = (playerId: string, otherId: string) => {
    const playerIds = (watchlist?.playerIds ?? []).map((id) =>
      id === playerId ? otherId : id === otherId ? playerId : id,
    );
    mutations.reorder.mutate({ watchlistId, playerIds }, { onError });
  };

  if (query.isLoading) return <LoadingSection layout="players" label="Loading watchlist details" rows={3} />;
  if (query.isLoadingError) return <LoadError message="This watchlist could not be loaded." onRetry={query.refetch} />;
  if (!watchlist) return null;

  return (
    <>
      <View>
        <View style={styles.header}>
          <Text style={[styles.grow, numeric, { color: colors.notification }]}>
            {watchlist.players.length} {watchlist.players.length === 1 ? "player" : "players"}
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setIsEditing(!isEditing)}
            style={styles.edit}
          >
            <Ionicons name={isEditing ? "checkmark" : "pencil-outline"} size={17} color={colors.tint} />
            <Text style={[typography.label, { color: colors.tint }]}>{isEditing ? "Done" : "Edit list"}</Text>
          </Pressable>
        </View>
        {watchlist.description ? (
          <Text style={[typography.small, { color: colors.notification }]}>{watchlist.description}</Text>
        ) : null}
        {watchlist.players.length === 0 ? (
          <Text style={[styles.empty, { color: colors.notification }]}>No players in this watchlist.</Text>
        ) : null}
        {watchlist.players.map((player, index, { length }) =>
          isEditing ? (
            <ListRow key={player._id} last={index === length - 1}>
              <PlayerSummary player={player} />
              <View style={styles.actions}>
                <IconButton
                  icon="arrow-up"
                  tone="notification"
                  accessibilityLabel={`Move up ${getPlayerDisplayName(player)}`}
                  disabled={isMutating || index === 0}
                  onPress={() => swap(player._id, watchlist.players[index - 1]._id)}
                />
                <IconButton
                  icon="arrow-down"
                  tone="notification"
                  accessibilityLabel={`Move down ${getPlayerDisplayName(player)}`}
                  disabled={isMutating || index === length - 1}
                  onPress={() => swap(player._id, watchlist.players[index + 1]._id)}
                />
                <IconButton
                  icon="trash-outline"
                  tone="danger"
                  accessibilityLabel={`Remove player ${getPlayerDisplayName(player)}`}
                  disabled={isMutating}
                  onPress={() => removePlayer(player._id)}
                />
              </View>
            </ListRow>
          ) : (
            <PlayerItem key={player._id} player={player} last={index === length - 1} />
          ),
        )}
      </View>
      <AppButton label="Add players" icon="add" variant="ghost" disabled={isMutating} onPress={() => setIsPickerOpen(true)} />
      {isEditing ? (
        <AppButton label="Delete watchlist" variant="danger" disabled={isMutating} onPress={confirmDelete} />
      ) : null}
      <PlayerPicker
        visible={isPickerOpen}
        title={`Add to ${watchlist?.name ?? "watchlist"}`}
        takenIds={takenIds}
        onAddAll={(playerIds) => mutations.addPlayers(watchlistId, playerIds)}
        onAdded={mutations.refresh}
        onClose={() => setIsPickerOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 44, flexDirection: "row", alignItems: "center" },
  grow: { flex: 1 },
  edit: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6 },
  empty: { paddingVertical: 12 },
  actions: { flexDirection: "row", marginRight: -10 },
});

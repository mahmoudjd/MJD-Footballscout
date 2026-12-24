import React, { useContext, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import PlayerPicker from "@/src/components/PlayerPicker";
import AnimatedEntrance from "@/src/components/ui/AnimatedEntrance";
import AppButton from "@/src/components/ui/AppButton";
import LoadError from "@/src/components/ui/LoadError";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import PressableScale from "@/src/components/ui/PressableScale";
import Colors from "@/src/constants/Colors";
import { AppContext } from "@/src/context/AppContext";
import { useWatchlist, useWatchlistMutations } from "@/src/queries/watchlists";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";
import { showError } from "@/src/utils/showError";

// Position-colour ring for player avatars — matches the PlayerItem tones.
function positionColor(position?: string) {
  const p = position || "";
  if (p.includes("Forward")) return "#f43f5e";
  if (p.includes("Midfielder")) return "#10b981";
  if (p.includes("Defender")) return "#0ea5e9";
  if (p.includes("Goalkeeper")) return "#f59e0b";
  return "#94a3b8";
}

export default function WatchlistPlayers({ watchlistId }: { watchlistId: string }) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const query = useWatchlist(watchlistId);
  const watchlist = query.data;
  const mutations = useWatchlistMutations();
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

  return (
    <>
      <View
        style={[
          styles.detailsBox,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {query.isLoading ? (
          <LoadingSection layout="players" label="Loading watchlist details" rows={3} />
        ) : query.isLoadingError ? (
          <LoadError message="This watchlist could not be loaded." onRetry={query.refetch} />
        ) : !watchlist ? (
          <Text style={{ color: colors.notification }}>Select a watchlist.</Text>
        ) : (
          <>
            <View style={styles.detailsHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.watchlistName, { color: colors.text }]}>
                  {watchlist.name}
                </Text>
                {watchlist.description ? (
                  <Text style={{ color: colors.notification, fontSize: 12 }}>
                    {watchlist.description}
                  </Text>
                ) : null}
                <View style={styles.activeBadgeRow}>
                  <View
                    style={[
                      styles.activeBadge,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.background,
                      },
                    ]}
                  >
                    <Ionicons name="radio-button-on-outline" size={11} color={colors.tint} />
                    <Text style={[styles.activeBadgeText, { color: colors.notification }]}>
                      Active board
                    </Text>
                  </View>
                </View>
              </View>
              <PressableScale
                scaleTo={0.92}
                accessibilityRole="button"
                accessibilityLabel="Delete watchlist"
                onPress={confirmDelete}
                style={[
                  styles.deleteButton,
                  {
                    backgroundColor: colors.card,
                  },
                  isMutating ? styles.disabled : undefined,
                ]}
                disabled={isMutating}
              >
                <Ionicons name="trash-outline" size={16} color="#ef4444" />
              </PressableScale>
            </View>

            <AppButton
              label="Add players"
              icon="person-add"
              size="md"
              disabled={isMutating}
              onPress={() => setIsPickerOpen(true)}
            />

            <View style={[styles.detailsDivider, { backgroundColor: colors.border }]} />

            <View style={[styles.sectionTitleRow, { marginTop: 10 }]}>
              <Ionicons name="people-outline" size={16} color={colors.tint} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Players ({watchlist.players.length})
              </Text>
            </View>
            {watchlist.players.length === 0 ? (
              <Text style={{ color: colors.notification }}>
                No players in this watchlist.
              </Text>
            ) : (
              <ScrollView
                style={styles.playersListScroll}
                contentContainerStyle={styles.playersListContent}
                showsVerticalScrollIndicator
                nestedScrollEnabled
              >
                {watchlist.players.map((item, index) => (
                  <AnimatedEntrance key={item._id} delay={index * 55}>
                  <View
                    style={[
                      styles.playerRow,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.background,
                      },
                    ]}
                  >
                    <View style={styles.playerIdentity}>
                      <Image
                        source={item.image || undefined}
                        style={[styles.playerAvatar, { borderColor: positionColor(item.position) }]}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                        transition={160}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text, fontWeight: "700" }} numberOfLines={1}>
                          {getPlayerDisplayName(item)}
                        </Text>
                        <Text style={{ color: colors.notification, fontSize: 12 }} numberOfLines={1}>
                          {item.currentClub || item.country}
                        </Text>
                      </View>
                    </View>
                    <PressableScale
                      scaleTo={0.9}
                      accessibilityRole="button"
                      accessibilityLabel="Remove player"
                      onPress={() => removePlayer(item._id)}
                      disabled={isMutating}
                      style={[
                        styles.removeButton,
                        {
                          backgroundColor: colors.card,
                        },
                        isMutating ? styles.disabled : undefined,
                      ]}
                    >
                      <Ionicons name="trash-outline" size={14} color="#ef4444" />
                    </PressableScale>
                    <View style={styles.reorderActions}>
                      <PressableScale
                        scaleTo={0.9}
                        accessibilityRole="button"
                        accessibilityLabel="Move up"
                        disabled={isMutating || index === 0}
                        onPress={() => swap(item._id, watchlist.players[index - 1]._id)}
                        style={[
                          styles.reorderButton,
                          (isMutating || index === 0) ? styles.disabled : undefined,
                          { borderColor: colors.border, backgroundColor: colors.card },
                        ]}
                      >
                        <Ionicons name="arrow-up" size={14} color={colors.notification} />
                      </PressableScale>
                      <PressableScale
                        scaleTo={0.9}
                        accessibilityRole="button"
                        accessibilityLabel="Move down"
                        disabled={isMutating || index === watchlist.players.length - 1}
                        onPress={() => swap(item._id, watchlist.players[index + 1]._id)}
                        style={[
                          styles.reorderButton,
                          (isMutating || index === watchlist.players.length - 1)
                            ? styles.disabled
                            : undefined,
                          { borderColor: colors.border, backgroundColor: colors.card },
                        ]}
                      >
                        <Ionicons name="arrow-down" size={14} color={colors.notification} />
                      </PressableScale>
                    </View>
                  </View>
                  </AnimatedEntrance>
                ))}
              </ScrollView>
            )}
          </>
        )}
      </View>
      <PlayerPicker
        visible={isPickerOpen}
        title={`Add to ${watchlist?.name ?? "watchlist"}`}
        takenIds={takenIds}
        onAdd={(playerId) => mutations.addPlayer(watchlistId, playerId)}
        onAdded={mutations.refresh}
        onClose={() => setIsPickerOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  detailsBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  detailsHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 10,
  },
  watchlistName: {
    fontSize: 18,
    fontWeight: "800",
  },
  activeBadgeRow: {
    marginTop: 8,
  },
  activeBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  activeBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: "#ef4444",
    borderRadius: 10,
    width: 40,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  detailsDivider: {
    width: "100%",
    height: 1,
    marginTop: 10,
    marginBottom: 2,
    opacity: 0.6,
  },
  playerRow: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
  },
  playersListScroll: {
    maxHeight: 296,
  },
  playersListContent: {
    gap: 8,
    paddingBottom: 2,
  },
  playerIdentity: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  playerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    backgroundColor: "#dbe4ec",
  },
  removeButton: {
    borderWidth: 1,
    borderColor: "#ef4444",
    borderRadius: 10,
    width: 34,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  reorderActions: {
    marginLeft: 8,
    gap: 6,
  },
  reorderButton: {
    borderWidth: 1,
    borderRadius: 8,
    width: 28,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.6,
  },
});

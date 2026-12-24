import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Menu } from "react-native-paper";
import AppButton from "@/src/components/ui/AppButton";
import { radius } from "@/src/constants/Theme";
import { useWatchlistMutations, useWatchlists } from "@/src/queries/watchlists";
import { showError } from "@/src/utils/showError";
import { useColors } from "@/src/utils/useColors";
import { useTabSegment } from "@/src/utils/usePlayerHref";

/** Lists the watchlists; the ones that already hold the player are checked. */
export default function AddToWatchlist({ playerId }: { playerId: string }) {
  const colors = useColors();
  const tab = useTabSegment();
  const { data: watchlists, isLoading, refetch } = useWatchlists();
  const { addPlayers, refresh } = useWatchlistMutations();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const saved = watchlists?.some((list) => list.playerIds?.includes(playerId));

  const add = async (watchlistId: string) => {
    setOpen(false);
    setSaving(true);
    try {
      await addPlayers(watchlistId, [playerId]);
      await refresh();
    } catch (error) {
      showError("Error", error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.grow}>
      <Menu
        visible={open}
        onDismiss={() => setOpen(false)}
        contentStyle={[styles.menu, { backgroundColor: colors.card, borderColor: colors.border }]}
        anchor={
          <AppButton
            label="Watchlist"
            icon={saved ? "bookmark" : "bookmark-outline"}
            accessibilityHint="Choose a watchlist for this player"
            loading={saving}
            disabled={saving || isLoading}
            onPress={() => setOpen(true)}
          />
        }
      >
        {watchlists?.map(({ _id, name, playerIds }) => (
          <Menu.Item
            key={_id}
            title={name}
            titleStyle={{ color: colors.text }}
            leadingIcon={playerIds?.includes(playerId) ? "check" : "plus"}
            disabled={playerIds?.includes(playerId)}
            onPress={() => void add(_id)}
          />
        ))}
        {watchlists?.length ? null : (
          <Menu.Item
            title={watchlists ? "Create a watchlist" : "Watchlists unavailable. Retry"}
            titleStyle={{ color: colors.text }}
            onPress={() => {
              setOpen(false);
              if (watchlists) router.push(`/${tab}/watchlists` as never);
              else void refetch();
            }}
          />
        )}
      </Menu>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  menu: { borderWidth: 1, borderRadius: radius.lg },
});

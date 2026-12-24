import React from "react";
import { StyleSheet, View } from "react-native";
import { Link } from "expo-router";
import Badge from "@/src/components/ui/Badge";
import ListRow from "@/src/components/ui/ListRow";
import Portrait from "@/src/components/ui/Portrait";
import { Text } from "@/src/components/ui/Text";
import { numeric, typography } from "@/src/constants/Theme";
import type { PlayerType } from "@/src/data/Types";
import { getPlayerDisplayName, positionCode } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";
import { usePlayerHrefBuilder } from "@/src/utils/usePlayerHref";

/** Satisfied by full players and by the shorter highlight items. */
export type RowPlayer = Pick<PlayerType, "_id" | "name" | "position"> &
  Partial<Pick<PlayerType, "title" | "image" | "country" | "currentClub" | "elo" | "legend">>;

export function playerClub(player: Partial<Pick<PlayerType, "legend" | "country" | "currentClub">>) {
  const club = player.legend ? ["Legend", player.country].filter(Boolean).join(" · ") : player.currentClub || player.country;
  return club || "Unknown club";
}

/** Portrait, name and club; the row around it decides what a tap does. */
export function PlayerSummary({ player, details }: { player: Omit<RowPlayer, "_id">; details?: string }) {
  const colors = useColors();
  const name = getPlayerDisplayName(player);
  return (
    <>
      <Portrait image={player.image} name={name} />
      <View style={styles.text}>
        <Text style={[typography.rowTitle, { color: colors.text }]} numberOfLines={1}>{name}</Text>
        <Text style={[typography.small, { color: colors.notification }]} numberOfLines={1}>
          {details ?? playerClub(player)}
        </Text>
      </View>
    </>
  );
}

type Props = {
  player: RowPlayer;
  last?: boolean;
  /** Replaces the ELO at the right. */
  badge?: string;
  rank?: number;
};

function PlayerItem({ player, last, badge, rank }: Props) {
  const colors = useColors();
  const buildHref = usePlayerHrefBuilder();
  const value = badge ?? (player.elo ? String(Math.round(player.elo)) : "–");
  return (
    <Link href={buildHref(player._id)} asChild>
      <ListRow
        last={last}
        accessibilityLabel={`${getPlayerDisplayName(player)}, ${player.position || "position unknown"}, ${playerClub(player)}, ${badge ? badge : `ELO ${player.elo || "not available"}`}`}
        accessibilityHint="Opens the player profile"
      >
        {rank ? (
          <Text style={[typography.label, numeric, styles.rank, { color: colors.notification }]}>{rank}</Text>
        ) : null}
        <PlayerSummary player={player} />
        <Text style={[typography.small, { color: colors.notification }]}>{positionCode(player.position)}</Text>
        <Badge>{value}</Badge>
      </ListRow>
    </Link>
  );
}

const styles = StyleSheet.create({ text: { flex: 1, minWidth: 0, gap: 1 }, rank: { minWidth: 20 } });

export default React.memo(PlayerItem);

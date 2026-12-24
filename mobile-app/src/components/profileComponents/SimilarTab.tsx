import React from "react";
import { StyleSheet, View } from "react-native";
import PlayerItem from "@/src/components/PlayerItem";
import ProfileSection from "@/src/components/profileComponents/ProfileSection";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import { Text } from "@/src/components/ui/Text";
import { typography } from "@/src/constants/Theme";
import { useSimilarPlayers } from "@/src/queries/players";
import { useColors } from "@/src/utils/useColors";

export default function SimilarTab({ playerId }: { playerId: string }) {
  const colors = useColors();
  const query = useSimilarPlayers(playerId);
  const items = query.data?.items ?? [];
  return (
    <ProfileSection title="Similar players">
      {query.isLoading ? (
        <LoadingSection label="Loading similar players" />
      ) : items.length === 0 ? (
        <Text style={{ color: colors.notification }}>No similar players found.</Text>
      ) : (
        items.map(({ player, similarityScore, reasons }, index) => (
          <View
            key={player._id}
            style={index < items.length - 1 && [styles.item, { borderColor: colors.border }]}
          >
            <PlayerItem player={player} last badge={`${Math.round(similarityScore)}% match`} />
            {reasons.length > 0 ? (
              <Text style={[typography.small, styles.reasons, { color: colors.notification }]}>{reasons.join(" · ")}</Text>
            ) : null}
          </View>
        ))
      )}
    </ProfileSection>
  );
}

const styles = StyleSheet.create({
  item: { borderBottomWidth: 1 },
  // Lines up with the name next to the portrait.
  reasons: { marginLeft: 56, marginTop: -4, marginBottom: 12 },
});

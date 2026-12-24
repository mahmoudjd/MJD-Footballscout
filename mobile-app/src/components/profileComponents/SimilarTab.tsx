import React, { useContext } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Link } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ProfileSection from "@/src/components/profileComponents/ProfileSection";
import AnimatedBar from "@/src/components/ui/AnimatedBar";
import AnimatedEntrance from "@/src/components/ui/AnimatedEntrance";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import PressableScale from "@/src/components/ui/PressableScale";
import Colors from "@/src/constants/Colors";
import { radius } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import { useSimilarPlayers } from "@/src/queries/players";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";
import { usePlayerHrefBuilder } from "@/src/utils/usePlayerHref";

export default function SimilarTab({ playerId }: { playerId: string }) {
  const { isDark } = useContext(AppContext);
  const palette = Colors[isDark ? "dark" : "light"];
  const buildPlayerHref = usePlayerHrefBuilder();
  const query = useSimilarPlayers(playerId);
  const items = query.data?.items ?? [];

  return (
    <ProfileSection icon="people-outline" title="Similar Players">
      <Text style={[styles.similarSubtitle, { color: palette.notification }]}>
        Data-based matches ranked by profile similarity. The reasons explain each score.
      </Text>

      {query.isLoading ? (
        <LoadingSection label="Loading similar players" />
      ) : items.length === 0 ? (
        <Text style={{ color: palette.notification }}>No similar players found.</Text>
      ) : (
        <View style={styles.similarList}>
          {items.map((item, index) => {
            const sp = item.player;
            const match = Math.round(item.similarityScore);
            const matchColor = match >= 85 ? "#059669" : match >= 70 ? "#65a30d" : "#d97706";
            return (
              <AnimatedEntrance key={sp._id} delay={index * 70}>
                <View
                  style={[styles.matchCard, { borderColor: palette.border, backgroundColor: palette.background }]}
                >
                  <View style={styles.matchTopRow}>
                    <View style={[styles.matchBadge, { backgroundColor: `${matchColor}1f` }]}>
                      <Text style={[styles.matchBadgeText, { color: matchColor }]}>{match}% Match</Text>
                    </View>
                    <Text style={[styles.profileFitLabel, { color: palette.notification }]}>Profile Fit</Text>
                  </View>

                  <AnimatedBar
                    progress={match}
                    color={matchColor}
                    trackColor={isDark ? "rgba(255,255,255,0.08)" : "rgba(20,27,66,0.08)"}
                    height={8}
                    delay={index * 70}
                  />

                  <View style={styles.matchIdentityRow}>
                    <Image
                      source={sp.image || undefined}
                      style={[styles.similarAvatar, { backgroundColor: palette.surfaceSoft }]}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      transition={160}
                    />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.similarName, { color: palette.text }]} numberOfLines={1}>
                        {getPlayerDisplayName(sp)}
                      </Text>
                      <Text style={[styles.similarMeta, { color: palette.notification }]} numberOfLines={1}>
                        {sp.currentClub || sp.country || "Unknown"}
                      </Text>
                      <Text style={[styles.similarMeta, { color: palette.notification }]} numberOfLines={1}>
                        {sp.position} · {typeof sp.age === "number" ? `${sp.age}y` : "–"} · ELO{" "}
                        {typeof sp.elo === "number" ? sp.elo : "–"}
                      </Text>
                    </View>
                    <Link href={buildPlayerHref(sp._id)} asChild>
                      <PressableScale
                        scaleTo={0.96}
                        style={StyleSheet.flatten([styles.viewProfileBtn, { borderColor: palette.border }])}
                      >
                        <Text style={[styles.viewProfileText, { color: palette.text }]}>View</Text>
                        <Ionicons name="chevron-forward" size={13} color={palette.text} />
                      </PressableScale>
                    </Link>
                  </View>

                  {item.reasons.length > 0 ? (
                    <View style={styles.reasonRow}>
                      {item.reasons.map((reason) => (
                        <View
                          key={reason}
                          style={[styles.reasonChip, { borderColor: palette.border, backgroundColor: palette.card }]}
                        >
                          <Text style={[styles.reasonText, { color: palette.notification }]}>{reason}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </AnimatedEntrance>
            );
          })}
        </View>
      )}
    </ProfileSection>
  );
}

const styles = StyleSheet.create({
  similarSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: -4,
    marginBottom: 10,
  },
  similarList: {
    gap: 10,
  },
  similarAvatar: {
    width: 46,
    height: 46,
    borderRadius: radius.sm,
  },
  similarName: {
    fontSize: 14,
    fontWeight: "800",
  },
  similarMeta: {
    fontSize: 11.5,
    marginTop: 2,
    fontWeight: "500",
  },
  matchCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  matchTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  matchBadge: {
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  matchBadgeText: {
    fontSize: 12.5,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  profileFitLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  matchIdentityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  viewProfileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  viewProfileText: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  reasonRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  reasonChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  reasonText: {
    fontSize: 11,
    fontWeight: "600",
  },
});

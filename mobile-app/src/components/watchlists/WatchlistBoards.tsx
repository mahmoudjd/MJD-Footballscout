import React, { useContext } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AnimatedEntrance from "@/src/components/ui/AnimatedEntrance";
import LoadError from "@/src/components/ui/LoadError";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import PressableScale from "@/src/components/ui/PressableScale";
import Colors from "@/src/constants/Colors";
import { numeric, onTint } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import { useWatchlists } from "@/src/queries/watchlists";

function formatBoardDate(value?: string) {
  if (!value) return "n/a";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "n/a";
  return parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function WatchlistBoards({
  selectedId,
  onSelect,
}: {
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const query = useWatchlists();
  const watchlists = query.data ?? [];

  return (
    <View style={styles.boardsSection}>
      <View style={styles.boardsHeaderRow}>
        <View style={styles.sectionTitleRow}>
          <Ionicons name="albums-outline" size={16} color={colors.tint} />
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Your boards</Text>
        </View>
        <View
          style={[
            styles.boardsCountPill,
            {
              borderColor: colors.border,
              backgroundColor: colors.card,
            },
          ]}
        >
          <Text style={[styles.boardsCountText, numeric, { color: colors.text }]}>{watchlists.length}</Text>
        </View>
      </View>

      {query.isLoading ? (
        <LoadingSection layout="list" label="Loading watchlists" rows={3} />
      ) : query.isLoadingError ? (
        <LoadError message="Watchlists could not be loaded." onRetry={query.refetch} />
      ) : watchlists.length === 0 ? (
        <View
          style={[
            styles.emptyBoardsBox,
            {
              borderColor: colors.border,
              backgroundColor: colors.card,
            },
          ]}
        >
          <Text style={{ color: colors.notification }}>
            No watchlists available. Create your first board above.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.boardsListScroll}
          contentContainerStyle={styles.boardsList}
          showsVerticalScrollIndicator
          nestedScrollEnabled
        >
          {watchlists.map((item, boardIndex) => {
            const selected = item._id === selectedId;
            return (
              <AnimatedEntrance key={item._id} delay={boardIndex * 55}>
              <PressableScale
                scaleTo={0.98}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={item.name}
                onPress={() => onSelect(item._id)}
                style={[
                  styles.boardListItem,
                  {
                    borderColor: selected ? colors.tint : colors.border,
                    backgroundColor: selected
                      ? (isDark ? "rgba(201,226,101,0.10)" : "rgba(215,255,69,0.20)")
                      : colors.card,
                  },
                ]}
              >
                <View style={styles.boardListMain}>
                  <Text style={[styles.boardListTitle, { color: colors.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text
                    style={[styles.boardListDescription, { color: colors.notification }]}
                    numberOfLines={1}
                  >
                    {item.description?.trim() || "No description yet."}
                  </Text>
                </View>

                <View style={styles.boardListRight}>
                  <Text style={[styles.boardListUpdatedText, { color: colors.notification }]}>
                    {formatBoardDate(item.updatedAt)}
                  </Text>
                  <View style={styles.boardListActions}>
                    <View
                      style={[
                        styles.boardListCountBadge,
                        {
                          borderColor: colors.border,
                          backgroundColor: colors.background,
                        },
                      ]}
                    >
                      <Ionicons name="people-outline" size={11} color={colors.notification} />
                      <Text style={[styles.boardListCountText, numeric, { color: colors.text }]}>
                        {item.playerCount || 0}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.boardSelectedIconWrap,
                        {
                          borderColor: selected ? colors.tint : colors.border,
                          backgroundColor: selected ? colors.tint : colors.background,
                        },
                      ]}
                    >
                      <Ionicons
                        name={selected ? "checkmark" : "ellipse-outline"}
                        size={12}
                        color={selected ? onTint(isDark) : colors.notification}
                      />
                    </View>
                  </View>
                </View>
              </PressableScale>
              </AnimatedEntrance>
            );
          })}
        </ScrollView>
      )}
    </View>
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
  boardsSection: {
    marginBottom: 12,
  },
  boardsHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  boardsCountPill: {
    borderWidth: 1,
    borderRadius: 999,
    minWidth: 30,
    height: 24,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  boardsCountText: {
    fontSize: 12,
    fontWeight: "700",
  },
  boardsList: {
    gap: 8,
    paddingBottom: 2,
  },
  boardsListScroll: {
    maxHeight: 262,
  },
  boardListItem: {
    borderWidth: 1,
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  boardListMain: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  boardListTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  boardListDescription: {
    fontSize: 12,
    lineHeight: 15,
  },
  boardListRight: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 6,
  },
  boardListUpdatedText: {
    fontSize: 10,
    fontWeight: "500",
  },
  boardListActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  boardListCountBadge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 3,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  boardListCountText: {
    fontSize: 11,
    fontWeight: "700",
  },
  boardSelectedIconWrap: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyBoardsBox: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
});

import React, { useContext, useEffect, useMemo, useState } from "react";
import { Keyboard, Modal, Platform, Pressable, ScrollView, SectionList, StyleSheet, View } from "react-native";
import { Text, TextInput } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { suggestPlayers } from "@/src/api/players";
import { PlayerSummary } from "@/src/components/PlayerItem";
import AppButton from "@/src/components/ui/AppButton";
import Chip from "@/src/components/ui/Chip";
import { LoadingSection } from "@/src/components/ui/LoadingState";
import Colors from "@/src/constants/Colors";
import { numeric, radius, spacing, typography } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import type { RecruitmentPriority, SearchPlayerType } from "@/src/data/Types";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";
import {
  addPicks,
  addPicksAtOnce,
  findPlayers,
  pickerPositions,
  pickKey,
  type PickerPosition,
  type PlayerPick,
} from "@/src/utils/playerPicker";
import { useAllPlayers, useSavePlayer } from "@/src/queries/players";
import { useAuthorizedRequest } from "@/src/utils/useAuthorizedRequest";

const priorities: RecruitmentPriority[] = ["low", "medium", "high", "critical"];

interface PickerProps {
  title: string;
  /** Called for one player after the other. */
  onAdd?: (playerId: string, priority: RecruitmentPriority) => unknown;
  /** Called once with all players, instead of `onAdd`. */
  onAddAll?: (playerIds: string[]) => unknown;
  /** Refreshes the screen behind the picker once everything is added. */
  onAdded?: () => Promise<unknown>;
  onClose: () => void;
  /** Shown as already added. */
  takenIds?: ReadonlySet<string>;
  /** Offered first, for example the players on a watchlist. */
  watchlistIds?: ReadonlySet<string>;
  withPriority?: boolean;
  /** Picking another player replaces the first one. */
  single?: boolean;
  initialPosition?: PickerPosition;
}

export default function PlayerPicker({ visible, ...props }: PickerProps & { visible: boolean }) {
  const [saving, setSaving] = useState(false);
  const close = () => {
    if (!saving) props.onClose();
  };
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <PickerBody {...props} onClose={close} saving={saving} setSaving={setSaving} />
    </Modal>
  );
}

function PickerBody({
  title,
  onAdd = () => {},
  onAddAll,
  onAdded,
  onClose,
  takenIds,
  watchlistIds,
  withPriority,
  single,
  initialPosition,
  saving,
  setSaving,
}: PickerProps & { saving: boolean; setSaving: (saving: boolean) => void }) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const insets = useSafeAreaInsets();
  const authorized = useAuthorizedRequest();
  const { data: players, isLoadingError: loadFailed, refetch } = useAllPlayers();
  const savePlayer = useSavePlayer();
  const [suggestions, setSuggestions] = useState<{ query: string; players: SearchPlayerType[] }>({
    query: "",
    players: [],
  });
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState<PickerPosition | null>(initialPosition ?? null);
  const [showAll, setShowAll] = useState(false);
  const [showSelected, setShowSelected] = useState(false);
  const [picks, setPicks] = useState<PlayerPick[]>([]);
  const [error, setError] = useState("");

  const onlyIds = !showAll && watchlistIds?.size ? watchlistIds : undefined;
  const query = search.trim();
  const asksCatalogue = !onlyIds && query.length >= 3;

  useEffect(() => {
    if (!asksCatalogue) return;
    let current = true;
    const timer = setTimeout(async () => {
      // Saved players stay usable when the catalogue is unavailable.
      const found = await authorized((token) => suggestPlayers(token, query)).catch(() => []);
      if (current) setSuggestions({ query, players: found });
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [asksCatalogue, authorized, query]);

  const { saved, unsaved } = useMemo(
    () =>
      findPlayers({
        players: players ?? [],
        // Never show matches for an earlier search.
        catalogue: asksCatalogue && suggestions.query === query ? suggestions.players : [],
        search: query,
        position,
        onlyIds,
      }),
    [players, asksCatalogue, suggestions, query, position, onlyIds],
  );
  const isTaken = (player: SearchPlayerType) => Boolean(player._id && takenIds?.has(player._id));
  const selected = picks.filter(({ player }) => !isTaken(player));
  const onlySelected = showSelected && selected.length > 0;
  const isSearching =
    !onlySelected &&
    ((!players && !loadFailed) || (asksCatalogue && suggestions.query !== query));
  const sections = (
    onlySelected
      ? [{ title: "", data: selected.map(({ player }) => player) }]
      : [
          { title: "", data: saved },
          { title: "More from the catalogue", data: unsaved },
        ]
  ).filter(({ data }) => data.length);

  const toggle = (player: SearchPlayerType) => {
    Keyboard.dismiss();
    const key = pickKey(player);
    setPicks((current) =>
      current.some((pick) => pickKey(pick.player) === key)
        ? current.filter((pick) => pickKey(pick.player) !== key)
        : [...(single ? [] : current), { player, priority: "medium" }],
    );
  };

  const setPriority = (key: string, priority: RecruitmentPriority) =>
    setPicks((current) =>
      current.map((pick) => (pickKey(pick.player) === key ? { ...pick, priority } : pick)),
    );

  const submit = async () => {
    setSaving(true);
    setError("");
    const failed = onAddAll
      ? await addPicksAtOnce(selected, savePlayer, onAddAll)
      : await addPicks(selected, savePlayer, onAdd);
    await onAdded?.();
    setSaving(false);
    if (!failed.length) return onClose();
    setPicks(failed);
    setError(
      `${failed.map(({ player }) => getPlayerDisplayName(player)).join(", ")} could not be added. Try again.`,
    );
  };

  const renderPlayer = ({ item: player }: { item: SearchPlayerType }) => {
    const key = pickKey(player);
    const taken = isTaken(player);
    const pick = selected.find((entry) => pickKey(entry.player) === key);
    const checked = taken || Boolean(pick);
    const name = getPlayerDisplayName(player);
    const details = [player.position, player.currentClub || player.country, player.age && `${player.age} yrs`]
      .filter(Boolean)
      .join(" · ");
    return (
      <View style={[styles.row, pick ? { backgroundColor: colors.band } : undefined]}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`${name}, ${details}`}
          accessibilityState={{ checked, disabled: taken || saving }}
          disabled={taken || saving}
          onPress={() => toggle(player)}
          style={[styles.rowMain, taken ? styles.taken : undefined]}
        >
          <Ionicons
            name={checked ? "checkmark-circle" : "ellipse-outline"}
            size={24}
            color={checked ? colors.tint : colors.notification}
          />
          <PlayerSummary player={player} details={details} />
          <Text style={[typography.label, numeric, { color: colors.notification }]}>
            {taken ? "Added" : player._id ? `ELO ${player.elo || "—"}` : "New"}
          </Text>
        </Pressable>
        {pick && withPriority ? (
          <View accessibilityLabel={`Priority for ${name}`} style={styles.priorities}>
            {priorities.map((priority) => {
              const active = pick.priority === priority;
              return (
                <Pressable
                  key={priority}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  disabled={saving}
                  hitSlop={4}
                  onPress={() => setPriority(key, priority)}
                  style={[
                    styles.priority,
                    {
                      backgroundColor: active ? colors.badge : colors.card,
                      borderColor: active ? colors.badge : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[styles.priorityText, { color: active ? colors.badgeText : colors.text }]}
                  >
                    {priority}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View
      style={[
        styles.sheet,
        {
          backgroundColor: colors.background,
          // Only iOS shows a sheet below the status bar.
          paddingTop: Platform.OS === "ios" ? spacing.lg : insets.top + spacing.md,
        },
      ]}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[typography.h2, styles.grow, { color: colors.text }]}>
          {title}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          disabled={saving}
          hitSlop={10}
          onPress={onClose}
        >
          <Ionicons name="close" size={26} color={colors.text} />
        </Pressable>
      </View>

      <View style={[styles.search, { backgroundColor: colors.surfaceSoft }]}>
        <Ionicons name="search-outline" size={18} color={colors.notification} />
        <TextInput
          accessibilityLabel="Search players"
          placeholder="Search name, club or country"
          placeholderTextColor={colors.notification}
          value={search}
          onChangeText={(text) => {
            setSearch(text);
            setShowSelected(false);
          }}
          autoCorrect={false}
          autoCapitalize="none"
          maxLength={100}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={[styles.input, { color: colors.text }]}
        />
      </View>

      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.chips}
        >
          {selected.length ? (
            <Chip
              label={`Selected ${selected.length}`}
              active={onlySelected}
              onPress={() => setShowSelected(!onlySelected)}
            />
          ) : null}
          {watchlistIds?.size ? (
            <Chip
              label="From watchlists"
              active={!onlySelected && !showAll}
              onPress={() => {
                setShowAll(onlySelected ? false : !showAll);
                setShowSelected(false);
              }}
            />
          ) : null}
          {pickerPositions.map((value) => (
            <Chip
              key={value}
              label={`${value}s`}
              active={!onlySelected && position === value}
              onPress={() => {
                setPosition(!onlySelected && position === value ? null : value);
                setShowSelected(false);
              }}
            />
          ))}
        </ScrollView>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={pickKey}
        renderItem={renderPlayer}
        renderSectionHeader={({ section }) =>
          section.title ? (
            <Text style={[typography.label, styles.sectionTitle, { color: colors.notification }]}>
              {section.title}
            </Text>
          ) : null
        }
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        style={styles.grow}
        contentContainerStyle={styles.list}
        ListFooterComponent={
          isSearching ? (
            <LoadingSection label="Loading players" rows={3} />
          ) : loadFailed ? (
            <View style={styles.message}>
              <Text accessibilityRole="alert" style={{ color: colors.text }}>
                Player list unavailable.
              </Text>
              <AppButton label="Retry" size="sm" variant="ghost" fullWidth={false} onPress={() => void refetch()} />
            </View>
          ) : !sections.length ? (
            <View style={styles.message}>
              <Text style={{ color: colors.notification }}>
                {onlyIds ? "No match on your watchlists." : "No players found."}
              </Text>
              {onlyIds ? (
                <AppButton
                  label="Search all players"
                  size="sm"
                  variant="ghost"
                  fullWidth={false}
                  onPress={() => setShowAll(true)}
                />
              ) : null}
            </View>
          ) : undefined
        }
      />

      <View
        style={[
          styles.footer,
          { borderColor: colors.border, paddingBottom: Math.max(insets.bottom, spacing.md) },
        ]}
      >
        {error ? (
          <Text accessibilityRole="alert" style={{ color: colors.danger }}>
            {error}
          </Text>
        ) : null}
        <AppButton
          label={selected.length > 1 ? `Add ${selected.length} players` : "Add player"}
          size="md"
          loading={saving}
          disabled={!selected.length}
          onPress={submit}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  grow: { flex: 1, minWidth: 0 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  input: { flex: 1, minWidth: 0, fontSize: 16, paddingVertical: spacing.md },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  list: { paddingHorizontal: spacing.sm, paddingBottom: spacing.lg },
  row: { borderRadius: radius.md },
  rowMain: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 60,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  taken: { opacity: 0.55 },
  priorities: {
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.md,
  },
  priority: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  priorityText: { fontSize: 13, fontWeight: "600", textTransform: "capitalize" },
  sectionTitle: { paddingHorizontal: spacing.sm, paddingTop: spacing.lg, paddingBottom: spacing.xs },
  message: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xxxl },
  footer: { borderTopWidth: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.sm },
});

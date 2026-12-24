import React from "react";
import { Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Portal } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppButton from "@/src/components/ui/AppButton";
import AppSelect, { type SelectOption } from "@/src/components/ui/AppSelect";
import Chip from "@/src/components/ui/Chip";
import Field from "@/src/components/ui/Field";
import IconButton from "@/src/components/ui/IconButton";
import { Text } from "@/src/components/ui/Text";
import { spacing, typography } from "@/src/constants/Theme";
import type { AdvancedSortBy, AdvancedSortOrder } from "@/src/data/Types";
import { formatMarketValue } from "@/src/utils/playerDisplay";
import { useColors } from "@/src/utils/useColors";

export type PlayerFilters = {
  position: string;
  country: string;
  club: string;
  minAge: string;
  maxAge: string;
  minValue: string;
  maxValue: string;
  sortBy: AdvancedSortBy | "";
  order: AdvancedSortOrder | "";
};

export const noFilters: PlayerFilters = {
  position: "",
  country: "",
  club: "",
  minAge: "",
  maxAge: "",
  minValue: "",
  maxValue: "",
  sortBy: "",
  order: "",
};

const positions = ["Forward", "Midfielder", "Defender", "Goalkeeper", "Manager"];

const sortOptions: SelectOption[] = [
  { value: "elo", label: "ELO" },
  { value: "age", label: "Age" },
  { value: "value", label: "Market value" },
  { value: "name", label: "Name" },
  { value: "timestamp", label: "Last update" },
];

const orderOptions: SelectOption[] = [
  { value: "desc", label: "Descending" },
  { value: "asc", label: "Ascending" },
];

const pageSizes = [5, 10, 25];

function rangeLabel(name: string, min: string, max: string) {
  if (min && max) return `${name} ${min}–${max}`;
  return min ? `${name} from ${min}` : `${name} up to ${max}`;
}

/** What a chip in the player list shows, and the change that removes it. */
export function getActiveFilters(filters: PlayerFilters) {
  const { position, country, club, minAge, maxAge, minValue, maxValue } = filters;
  const amount = (value: string) => value && formatMarketValue(value, "€");
  const active: Array<{ label: string; reset: Partial<PlayerFilters> }> = [];
  if (position) active.push({ label: position, reset: { position: "" } });
  if (minAge || maxAge) active.push({ label: rangeLabel("Age", minAge, maxAge), reset: { minAge: "", maxAge: "" } });
  if (minValue || maxValue)
    active.push({
      label: rangeLabel("Value", amount(minValue), amount(maxValue)),
      reset: { minValue: "", maxValue: "" },
    });
  if (country) active.push({ label: country, reset: { country: "" } });
  if (club) active.push({ label: club, reset: { club: "" } });
  return active;
}

export function sortLabel({ sortBy, order }: PlayerFilters) {
  const name = sortOptions.find(({ value }) => value === sortBy)?.label;
  return name ? `${name} ${order === "asc" ? "↑" : "↓"}` : "Sort";
}

type Props = {
  visible: boolean;
  filters: PlayerFilters;
  nationalities: SelectOption[];
  pageSize: number;
  /** Unknown while the filters are invalid. */
  total?: number;
  error?: string;
  onChange: (changes: Partial<PlayerFilters>) => void;
  onPageSizeChange: (size: number) => void;
  onReset: () => void;
  onClose: () => void;
};

/** A sheet; every change applies to the list behind it at once. */
export default function Filter({ visible, onClose, ...props }: Props) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {/* The menus of the selects open in here instead of behind the sheet. */}
      <Portal.Host>
        <FilterBody {...props} onClose={onClose} />
      </Portal.Host>
    </Modal>
  );
}

function Group({ title, children }: React.PropsWithChildren<{ title: string }>) {
  const colors = useColors();
  return (
    <View style={styles.group}>
      <Text style={[typography.label, { color: colors.text }]}>{title}</Text>
      {children}
    </View>
  );
}

function FilterBody({
  filters,
  nationalities,
  pageSize,
  total,
  error,
  onChange,
  onPageSizeChange,
  onReset,
  onClose,
}: Omit<Props, "visible">) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.sheet,
        // Only iOS shows a sheet below the status bar.
        { backgroundColor: colors.background, paddingTop: Platform.OS === "ios" ? spacing.lg : insets.top + spacing.md },
      ]}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[typography.h2, styles.grow, { color: colors.text }]}>Filters</Text>
        <AppButton label="Reset" size="sm" variant="ghost" fullWidth={false} onPress={onReset} />
        <IconButton icon="close" tone="notification" accessibilityLabel="Close filters" onPress={onClose} />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        style={styles.grow}
        contentContainerStyle={styles.content}
      >
        <Group title="Position">
          <View style={styles.wrap}>
            {positions.map((position) => {
              const active = filters.position === position;
              return (
                <Chip
                  key={position}
                  label={position}
                  active={active}
                  onPress={() => onChange({ position: active ? "" : position })}
                />
              );
            })}
          </View>
        </Group>
        <Group title="Age">
          <View style={styles.pair}>
            <Field style={styles.grow} placeholder="Min age" keyboardType="number-pad" value={filters.minAge} onChangeText={(minAge) => onChange({ minAge })} />
            <Field style={styles.grow} placeholder="Max age" keyboardType="number-pad" value={filters.maxAge} onChangeText={(maxAge) => onChange({ maxAge })} />
          </View>
        </Group>
        <Group title="Market value in €">
          <View style={styles.pair}>
            <Field style={styles.grow} placeholder="Min value" keyboardType="number-pad" value={filters.minValue} onChangeText={(minValue) => onChange({ minValue })} />
            <Field style={styles.grow} placeholder="Max value" keyboardType="number-pad" value={filters.maxValue} onChangeText={(maxValue) => onChange({ maxValue })} />
          </View>
        </Group>
        <Group title="Nationality and club">
          <View style={styles.pair}>
            <AppSelect
              placeholder="Nationality"
              options={nationalities}
              value={filters.country}
              onChange={(country) => onChange({ country })}
            />
            <Field style={styles.grow} placeholder="Club" value={filters.club} onChangeText={(club) => onChange({ club })} />
          </View>
        </Group>
        <Group title="Sort by">
          <View style={styles.pair}>
            <AppSelect
              placeholder="Default"
              options={sortOptions}
              value={filters.sortBy}
              onChange={(sortBy) => onChange({ sortBy: sortBy as PlayerFilters["sortBy"] })}
            />
            <AppSelect
              placeholder="Order"
              options={orderOptions}
              value={filters.order}
              onChange={(order) => onChange({ order: order as PlayerFilters["order"] })}
            />
          </View>
        </Group>
        <Group title="Players per page">
          <View style={styles.wrap}>
            {pageSizes.map((size) => (
              <Chip key={size} label={String(size)} active={size === pageSize} onPress={() => onPageSizeChange(size)} />
            ))}
          </View>
        </Group>
      </ScrollView>

      <View style={[styles.footer, { borderColor: colors.border, paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
        {error ? <Text accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Text> : null}
        <AppButton
          label={total === undefined ? "Show players" : `Show ${total.toLocaleString("en-GB")} player${total === 1 ? "" : "s"}`}
          onPress={onClose}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1 },
  grow: { flex: 1, minWidth: 0 },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.xs, paddingLeft: spacing.lg, paddingRight: spacing.sm },
  content: { gap: 22, padding: spacing.lg },
  group: { gap: spacing.sm },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  pair: { flexDirection: "row", gap: 10 },
  footer: { borderTopWidth: 1, gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
});

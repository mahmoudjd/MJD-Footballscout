import React from "react";
import { Pressable, ScrollView, StyleSheet } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { spacing, typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

type Props<T extends string> = {
  tabs: ReadonlyArray<{ key: T; label: string }>;
  value: T;
  onChange: (key: T) => void;
};

/** Runs to the screen edges, so the screen around it needs `spacing.lg` side padding. */
export default function UnderlineTabs<T extends string>({ tabs, value, onChange }: Props<T>) {
  const colors = useColors();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={[styles.bar, { borderColor: colors.border }]}
      contentContainerStyle={styles.content}
    >
      {tabs.map(({ key, label }) => {
        const selected = key === value;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            onPress={() => onChange(key)}
            style={[styles.tab, { borderColor: selected ? colors.tint : "transparent" }]}
          >
            <Text style={[typography.label, { color: selected ? colors.tint : colors.notification }]}>{label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: { flexGrow: 0, flexShrink: 0, marginHorizontal: -spacing.lg, borderBottomWidth: 1 },
  content: { gap: 22, paddingHorizontal: spacing.lg },
  tab: { minHeight: 46, justifyContent: "center", borderBottomWidth: 3 },
});

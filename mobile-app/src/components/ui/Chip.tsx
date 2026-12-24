import React from "react";
import { Pressable, StyleSheet, type PressableProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/src/components/ui/Text";
import { radius, typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

type Props = Omit<PressableProps, "children" | "style"> & {
  label: string;
  active?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  /** After the label, for example a cross on a filter that can be removed. */
  trailingIcon?: React.ComponentProps<typeof Ionicons>["name"];
};

export default function Chip({ label, active = false, icon, trailingIcon, ...props }: Props) {
  const colors = useColors();
  const color = active ? colors.badgeText : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      {...props}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: active ? colors.badge : colors.card, borderColor: active ? colors.badge : colors.border },
        pressed && styles.pressed,
      ]}
    >
      {icon ? <Ionicons name={icon} size={17} color={color} /> : null}
      <Text style={[typography.label, { color }]}>{label}</Text>
      {trailingIcon ? <Ionicons name={trailingIcon} size={16} color={color} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 14,
  },
  pressed: { opacity: 0.7 },
});

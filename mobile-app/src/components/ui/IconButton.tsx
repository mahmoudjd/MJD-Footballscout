import React from "react";
import { Pressable, StyleSheet, type PressableProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/src/utils/useColors";

type Props = Omit<PressableProps, "children" | "style"> & {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  accessibilityLabel: string;
  tone?: "tint" | "notification" | "danger";
};

export default function IconButton({ icon, tone = "tint", ...props }: Props) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      style={({ pressed }) => [styles.button, (pressed || props.disabled) && styles.faded]}
    >
      <Ionicons name={icon} size={22} color={colors[tone]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  faded: { opacity: 0.4 },
});

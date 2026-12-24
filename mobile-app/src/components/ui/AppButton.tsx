import Skeleton from "@/src/components/ui/Skeleton";
import React from "react";
import { StyleProp, StyleSheet, TextStyle, View, ViewStyle } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/src/utils/useColors";
import PressableScale from "@/src/components/ui/PressableScale";
import { radius, spacing } from "@/src/constants/Theme";

type Variant = "primary" | "ghost" | "danger";
type Size = "lg" | "md" | "sm";

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  iconPosition?: "left" | "right";
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  /** Fills the free space of a button row. `flexGrow` in `style` would stretch the height instead. */
  grow?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

const sizeMap: Record<Size, { minHeight: number; paddingH: number; fontSize: number; icon: number }> = {
  lg: { minHeight: 48, paddingH: spacing.xl, fontSize: 15, icon: 18 },
  md: { minHeight: 46, paddingH: spacing.lg, fontSize: 14, icon: 17 },
  sm: { minHeight: 44, paddingH: spacing.md, fontSize: 13, icon: 15 },
};

/** Primary is filled green; ghost and danger are outlined. */
export default function AppButton({
  label,
  onPress,
  variant = "primary",
  size = "lg",
  icon,
  iconPosition = "left",
  disabled = false,
  loading = false,
  fullWidth = true,
  grow = false,
  style,
  accessibilityLabel,
  accessibilityHint,
}: Props) {
  const colors = useColors();
  const dims = sizeMap[size];
  const isDisabled = disabled || loading;

  let backgroundColor: string;
  let borderColor: string;
  let contentColor: string;

  if (variant === "primary") {
    backgroundColor = colors.accent;
    borderColor = colors.accent;
    contentColor = colors.accentText;
  } else if (variant === "danger") {
    backgroundColor = colors.card;
    borderColor = colors.border;
    contentColor = colors.danger;
  } else {
    backgroundColor = colors.card;
    borderColor = colors.border;
    contentColor = colors.text;
  }

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      containerStyle={[fullWidth ? styles.fullWidth : styles.auto, grow && styles.grow]}
      style={[
        styles.base,
        {
          minHeight: dims.minHeight,
          paddingHorizontal: dims.paddingH,
          borderRadius: radius.md,
          backgroundColor,
          borderColor,
        },
        fullWidth ? styles.fullWidth : undefined,
        isDisabled ? styles.disabled : undefined,
        style,
      ]}
    >
      <View style={styles.content}>
        {icon && iconPosition === "left" ? (
          <Ionicons name={icon} size={dims.icon} color={contentColor} />
        ) : null}
        <Text style={[styles.label, { color: contentColor, fontSize: dims.fontSize } as TextStyle]}>
          {label}
        </Text>
        {icon && iconPosition === "right" ? (
          <Ionicons name={icon} size={dims.icon} color={contentColor} />
        ) : null}
      </View>
      {loading && <Skeleton height={3} width="60%" style={[styles.progress, { backgroundColor: contentColor }]} />}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  fullWidth: { width: "100%" },
  auto: { alignSelf: "flex-start" },
  grow: { flexGrow: 1 },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  label: {
    fontWeight: "600",
  },
  progress: { position: "absolute", bottom: 4, opacity: 0.55 },
  disabled: { opacity: 0.5 },
});

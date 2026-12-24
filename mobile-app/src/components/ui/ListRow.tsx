import React from "react";
import { Pressable, StyleSheet, View, type PressableProps } from "react-native";
import { useColors } from "@/src/utils/useColors";

type Props = Omit<PressableProps, "children" | "style"> & {
  children: React.ReactNode;
  /** Without a line below, for the last row. */
  last?: boolean;
  /** 46 instead of 64 points high. */
  thin?: boolean;
};

/** A row with a line below instead of a card. Pressable as soon as there is an `onPress`. */
export default function ListRow({ children, last, thin, ...props }: Props) {
  const colors = useColors();
  const style = [styles.row, thin && styles.thin, { borderColor: last ? "transparent" : colors.border }];
  if (!props.onPress) return <View style={style}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" {...props} style={({ pressed }) => [style, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  thin: { minHeight: 48 },
  pressed: { opacity: 0.6 },
});

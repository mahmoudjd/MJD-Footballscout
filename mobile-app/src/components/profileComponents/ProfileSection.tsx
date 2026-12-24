import React, { type PropsWithChildren } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

export default function ProfileSection({ title, children }: PropsWithChildren<{ title?: string }>) {
  const colors = useColors();
  return (
    <View>
      {title ? (
        <Text accessibilityRole="header" style={[typography.h2, styles.title, { color: colors.text }]}>{title}</Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ title: { marginBottom: 8 } });

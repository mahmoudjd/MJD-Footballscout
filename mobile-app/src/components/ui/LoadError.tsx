import React, { useContext } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import AppButton from "@/src/components/ui/AppButton";
import Colors from "@/src/constants/Colors";
import { spacing } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";

export default function LoadError({ message, onRetry }: { message: string; onRetry: () => unknown }) {
  const { isDark } = useContext(AppContext);
  return (
    <View style={styles.container}>
      <Text accessibilityRole="alert" style={{ color: Colors[isDark ? "dark" : "light"].text }}>
        {message}
      </Text>
      <AppButton label="Retry" size="sm" variant="ghost" fullWidth={false} onPress={() => void onRetry()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: spacing.md, paddingVertical: spacing.xl },
});

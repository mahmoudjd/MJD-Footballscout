import React, { useContext } from "react";
import { Link, usePathname } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import Colors from "@/src/constants/Colors";
import { AppContext } from "@/src/context/AppContext";
import { radius, typography } from "@/src/constants/Theme";

type Props = {
  message?: string;
  withTopInset?: boolean;
  title?: string;
  callbackUrl?: string;
  actionLabel?: string;
};

export default function AuthRequiredState({
  message = "Please login to access this feature.",
  withTopInset = false,
  title = "Login required",
  callbackUrl,
  actionLabel = "Open login",
}: Props) {
  const { isDark } = useContext(AppContext);
  const pathname = usePathname();
  const colorKey = isDark ? "dark" : "light";
  const normalizedCallback =
    typeof callbackUrl === "string" && callbackUrl.trim().startsWith("/")
      ? callbackUrl.trim()
      : pathname || "/";

  return (
    <SafeAreaView
      edges={withTopInset ? ["top", "left", "right", "bottom"] : ["left", "right", "bottom"]}
      style={[styles.container, { backgroundColor: Colors[colorKey].background }]}
    >
      <View
        style={[
          styles.card,
          {
            backgroundColor: Colors[colorKey].card,
            borderColor: Colors[colorKey].border,
          },
        ]}
      >
        <View style={[styles.iconWrap, { backgroundColor: Colors[colorKey].badge }]}>
          <Ionicons name="lock-closed-outline" size={22} color={Colors[colorKey].tint} />
        </View>
        <Text style={[styles.title, { color: Colors[colorKey].text }]}>{title}</Text>
        <Text style={[styles.message, { color: Colors[colorKey].notification }]}>{message}</Text>
        <Link href={{ pathname: "/login", params: { callbackUrl: normalizedCallback } }} asChild>
          <Pressable
            style={StyleSheet.flatten([
              styles.button,
              { backgroundColor: Colors[colorKey].accent },
            ])}
          >
            <Text style={[styles.buttonText, { color: Colors[colorKey].accentText }]}>{actionLabel}</Text>
          </Pressable>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingHorizontal: 22,
    paddingVertical: 22,
    alignItems: "center",
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  title: {
    ...typography.h2,
    marginTop: 6,
    marginBottom: 8,
    textAlign: "center",
  },
  message: {
    fontSize: 15,
    textAlign: "center",
    marginBottom: 16,
  },
  button: {
    borderRadius: radius.md,
    minHeight: 46,
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  buttonText: {
    fontWeight: "600",
  },
});

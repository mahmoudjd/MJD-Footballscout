import { Stack } from "expo-router";
import { useContext } from "react";
import { Platform } from "react-native";
import { AppContext } from "@/src/context/AppContext";
import { headerOptions } from "@/src/utils/navHeader";

/** Keeps the way back to the tab's first screen when a link opens a deeper one. */
export const unstable_settings = { initialRouteName: "index" };

/**
 * The stack of every tab. Player profiles, Compare and Watchlists are routes of
 * each tab, so opening one keeps the tab bar and the way back. Each screen sets
 * its title with ScreenHeader; only iOS shows a native header on the first one.
 */
export default function ContentTabStack({ rootHeader = true }: { rootHeader?: boolean }) {
  const { isDark } = useContext(AppContext);
  return (
    <Stack screenOptions={headerOptions(isDark)}>
      <Stack.Screen name="index" options={{ headerShown: rootHeader && Platform.OS === "ios" }} />
      <Stack.Screen name="[id]" options={{ headerLargeTitleEnabled: false }} />
      <Stack.Screen name="compare" options={{ headerLargeTitleEnabled: false }} />
    </Stack>
  );
}

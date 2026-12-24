import { Platform } from "react-native";
import Colors from "@/src/constants/Colors";
import { fonts, typography } from "@/src/constants/Theme";

/**
 * Shared native-header + content styling for the per-tab nested stacks, so
 * every pushed screen matches instead of repeating the same headerStyle block.
 */
export function headerOptions(isDark: boolean) {
  const colors = Colors[isDark ? "dark" : "light"];
  return {
    title: "",
    headerShadowVisible: false,
    headerTintColor: colors.tint,
    headerTitleStyle: { color: colors.text, fontFamily: fonts.display, fontSize: 21 },
    headerLargeTitleStyle: { color: colors.text, fontFamily: fonts.display, fontSize: typography.h1.fontSize },
    // From the start: switched on after loading, the title would begin collapsed.
    headerLargeTitleEnabled: true,
    headerLargeTitleShadowVisible: false,
    headerBackButtonDisplayMode: "minimal",
    // Without a background, iOS 26 lets the content scroll under Liquid Glass.
    headerStyle: Platform.OS === "ios" ? undefined : { backgroundColor: colors.background },
    contentStyle: { backgroundColor: colors.background },
  } as const;
}

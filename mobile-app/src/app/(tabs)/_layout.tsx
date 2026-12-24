import React from "react";
import { DynamicColorIOS, Platform } from "react-native";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import Colors from "@/src/constants/Colors";
import { fonts } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";

/**
 * NativeTabs deliberately follows the platform instead of imitating it:
 * UIKit supplies Liquid Glass on iOS 26 and Material supplies the Android bar.
 * Android's native component supports a maximum of five destinations, so
 * secondary tools such as Compare live in the More screen.
 */
export default function TabLayout() {
  const { isDark } = React.useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const adaptiveTint = Platform.OS === "ios"
    ? DynamicColorIOS({ light: Colors.light.tint, dark: Colors.dark.tint })
    : colors.tint;

  return (
    <NativeTabs
      backgroundColor={Platform.OS === "android" ? colors.card : undefined}
      iconColor={{ default: colors.notification, selected: adaptiveTint }}
      labelStyle={{
        default: { color: colors.notification, fontFamily: fonts.semibold },
        selected: { color: adaptiveTint, fontFamily: fonts.semibold },
      }}
      labelVisibilityMode="selected"
      minimizeBehavior="onScrollDown"
      indicatorColor={Platform.OS === "android" ? colors.badge : undefined}
      rippleColor={Platform.OS === "android" ? colors.badge : undefined}
      shadowColor={colors.border}
      tabBarRespectsIMEInsets
    >
      {/* Discover → search → find (Players) → build (Squad) → more. With its role,
          iOS 26 shows Search as a separate glass button that opens the search field. */}
      <NativeTabs.Trigger name="(home)">
        <NativeTabs.Trigger.Label>Discover</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "square.grid.2x2", selected: "square.grid.2x2.fill" }}
          md={{ default: "grid_view", selected: "grid_view" }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="search" role="search">
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "magnifyingglass", selected: "magnifyingglass" }}
          md={{ default: "search", selected: "search" }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="playerList">
        <NativeTabs.Trigger.Label>Players</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person.2", selected: "person.2.fill" }}
          md={{ default: "group", selected: "group" }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="shadow-team">
        <NativeTabs.Trigger.Label>Squad</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "sportscourt", selected: "sportscourt.fill" }}
          md={{ default: "stadium", selected: "stadium" }}
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Label>More</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="ellipsis.circle" md="more_horiz" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

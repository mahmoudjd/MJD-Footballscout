import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState, useMemo } from "react";
import { AppContext } from "../context/AppContext";
import { AuthProvider } from "../context/AuthContext";
import QueryProvider from "../queries/QueryProvider";
import Colors from "../constants/Colors";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useColorScheme } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MD3DarkTheme, MD3LightTheme, PaperProvider } from "react-native-paper";

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from "expo-router";

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: "(tabs)",
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require("../../assets/fonts/SpaceMono-Regular.ttf"),
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const theme = useColorScheme();

  const [isDark, setIsDark] = useState<boolean>(
    theme === "dark",
  );

  const appContext = useMemo(() => ({ isDark, setIsDark }), [isDark]);

  // Paint the native root window so the home-indicator / behind-nav area never
  // falls back to the default black window (showed as a black bar at the bottom).
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(Colors[isDark ? "dark" : "light"].background);
  }, [isDark]);
  const paperTheme = useMemo(() => {
    const colorKey = isDark ? "dark" : "light";
    const baseTheme = isDark ? MD3DarkTheme : MD3LightTheme;

    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        primary: Colors[colorKey].tint,
        secondary: "#65a30d",
        background: Colors[colorKey].background,
        surface: Colors[colorKey].card,
        surfaceVariant: isDark ? "#263445" : "#e7eef2",
        onSurface: Colors[colorKey].text,
        outline: Colors[colorKey].border,
      },
    };
  }, [isDark]);

  const navigationTheme = useMemo(() => {
    const baseTheme = isDark ? DarkTheme : DefaultTheme;
    const colorKey = isDark ? "dark" : "light";

    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        primary: Colors[colorKey].tint,
        background: Colors[colorKey].background,
        card: Colors[colorKey].card,
        text: Colors[colorKey].text,
        border: Colors[colorKey].border,
        notification: Colors[colorKey].accent,
      },
    };
  }, [isDark]);

  return (
    <SafeAreaProvider style={{ flex: 1, backgroundColor: Colors[isDark ? "dark" : "light"].background }}>
      <PaperProvider theme={paperTheme}>
        <AuthProvider>
          <QueryProvider>
            <AppContext.Provider value={appContext}>
              <ThemeProvider value={navigationTheme}>
                <Stack
                  screenOptions={{
                    contentStyle: { backgroundColor: Colors[isDark ? "dark" : "light"].background },
                    headerShadowVisible: false,
                    headerTintColor: Colors[isDark ? "dark" : "light"].text,
                    headerStyle: { backgroundColor: Colors[isDark ? "dark" : "light"].card },
                  }}
                >
                <Stack.Screen
                  name="(tabs)"
                  options={{ title: "Back", headerShown: false }}
                />
                {/* Everything else (player detail, Compare, Recruitment, Watchlists,
                    Help, Profile, Settings) now lives inside the tab stacks so the
                    native bottom tab bar stays visible. Only the auth screens remain
                    at the root — on-demand gated flows shown without the tab bar.
                    They render their own branded card with an in-card back button,
                    so the native header is intentionally hidden. */}
                <Stack.Screen name="login" options={{ headerShown: false }} />
                <Stack.Screen name="signup" options={{ headerShown: false }} />
                <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
                <Stack.Screen name="reset-password" options={{ headerShown: false }} />
                <Stack.Screen name="verify-email" options={{ headerShown: false }} />
                </Stack>
              </ThemeProvider>
              <StatusBar style={isDark ? "light" : "dark"} />
            </AppContext.Provider>
          </QueryProvider>
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

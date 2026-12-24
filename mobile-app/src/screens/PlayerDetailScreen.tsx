import { Stack, router, useLocalSearchParams, useNavigation } from "expo-router";
import { Text, Pressable } from "react-native";
import { useCallback, useContext, useEffect, useMemo } from "react";
import PlayerProfile from "@/src/components/PlayerProfile";
import Colors from "@/src/constants/Colors";
import { AppContext } from "@/src/context/AppContext";
import { usePlayer } from "@/src/queries/players";
import { useAuth } from "@/src/context/AuthContext";
import LoadingState from "@/src/components/ui/LoadingState";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import { errorMessage } from "@/src/utils/showError";
import { SafeAreaView } from "react-native-safe-area-context";
import AppBackground from "@/src/components/ui/AppBackground";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";
import { Ionicons } from "@expo/vector-icons";
import { useTabSegment } from "@/src/utils/usePlayerHref";

const ProfileScreen = () => {
  const { _id, id } = useLocalSearchParams<{ _id?: string | string[]; id?: string | string[] }>();
  const { isDark } = useContext(AppContext);
  const navigation = useNavigation();
  // The tab this profile was opened in ("(home)" | "search" | "playerList").
  // Everything that returns from this screen must stay in that tab.
  const tab = useTabSegment();
  const tabRoot = `/${tab}`;
  const { isAuthenticated, isAuthReady } = useAuth();
  const resolvedPlayerId = useMemo(() => {
    const rawId = Array.isArray(id) ? id[0] : id;
    const rawFallback = Array.isArray(_id) ? _id[0] : _id;
    const raw = rawId || rawFallback;
    return typeof raw === "string" ? raw : "";
  }, [_id, id]);
  // Return to THIS tab's copy of the player after login (not the root /:id route,
  // which always resolves to the Home tab and would drop the user out of context).
  const loginCallback = useMemo(
    () => (resolvedPlayerId ? `${tabRoot}/${resolvedPlayerId}` : tabRoot),
    [resolvedPlayerId, tabRoot],
  );

  const query = usePlayer(resolvedPlayerId);
  const player = query.data;
  const colorKey = isDark ? "dark" : "light";

  const handleBack = useCallback(() => {
    // Normal case: pop within this tab's stack (profile -> list, or similar
    // player -> previous player). When there is no back entry — e.g. login
    // replaced this screen in via loginCallback — fall back to THIS tab's list,
    // never a hardcoded other tab.
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    router.replace(tabRoot as never);
  }, [navigation, tabRoot]);

  useEffect(() => {
    if (isAuthReady && !isAuthenticated) {
      router.replace({ pathname: "/login", params: { callbackUrl: loginCallback } } as never);
    }
  }, [isAuthReady, isAuthenticated, loginCallback]);

  if (!isAuthReady) {
    return <LoadingState layout="profile" label="Loading player profile" />;
  }

  if (!isAuthenticated) {
    return (
      <AuthRequiredState
        withTopInset
        title="Profile requires login"
        message="Player profile is only available for logged-in users."
        callbackUrl={loginCallback}
      />
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: player ? getPlayerDisplayName(player) : "Profile",
          headerLeft: () => (
            <Pressable onPress={handleBack} style={{ paddingHorizontal: 4 }}>
              <Ionicons name="chevron-back" size={24} color={Colors[colorKey].text} />
            </Pressable>
          ),
        }}
      />
      {player ? (
        <PlayerProfile key={player._id} player={player} />
      ) : query.isLoading ? (
        <LoadingState layout="profile" label="Loading player profile" />
      ) : (
        <SafeAreaView
          edges={["left", "right", "bottom"]}
          style={{
            backgroundColor: Colors[colorKey].background,
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <AppBackground />
          <Text style={{ color: "red" }}>
            {resolvedPlayerId ? errorMessage(query.error) : "Missing player id"}
          </Text>
        </SafeAreaView>
      )}
    </>
  );
};

export default ProfileScreen;

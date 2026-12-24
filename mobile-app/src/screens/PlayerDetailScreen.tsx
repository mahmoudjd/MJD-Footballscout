import { Stack, router, useLocalSearchParams, useNavigation } from "expo-router";
import { Text } from "@/src/components/ui/Text";
import { useEffect, useMemo } from "react";
import PlayerProfile from "@/src/components/PlayerProfile";
import IconButton from "@/src/components/ui/IconButton";
import { useColors } from "@/src/utils/useColors";
import { usePlayer } from "@/src/queries/players";
import { useAuth } from "@/src/context/AuthContext";
import LoadingState from "@/src/components/ui/LoadingState";
import AuthRequiredState from "@/src/components/ui/AuthRequiredState";
import { errorMessage } from "@/src/utils/showError";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTabSegment } from "@/src/utils/usePlayerHref";

const ProfileScreen = () => {
  const { _id, id } = useLocalSearchParams<{ _id?: string | string[]; id?: string | string[] }>();
  const colors = useColors();
  const navigation = useNavigation();
  // The tab this profile was opened in.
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

  // No way back, e.g. after signing in: go to THIS tab's list, never to another tab.
  const leave = () => router.replace(tabRoot as never);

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
          // iOS and Android draw their own back button as soon as there is a way back.
          headerLeft: navigation.canGoBack()
            ? undefined
            : () => <IconButton icon="chevron-back" accessibilityLabel="Go back" onPress={leave} />,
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
            backgroundColor: colors.background,
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Text style={{ color: colors.danger }}>
            {resolvedPlayerId ? errorMessage(query.error) : "Missing player id"}
          </Text>
        </SafeAreaView>
      )}
    </>
  );
};

export default ProfileScreen;

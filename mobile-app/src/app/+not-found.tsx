import { Stack, router } from "expo-router";
import AppButton from "@/src/components/ui/AppButton";
import PageHeader from "@/src/components/ui/PageHeader";
import ScreenContainer from "@/src/components/ui/ScreenContainer";

export default function NotFoundScreen() {
  return (
    <ScreenContainer>
      <Stack.Screen options={{ title: "" }} />
      <PageHeader title="This screen doesn't exist" />
      <AppButton label="Go to Discover" onPress={() => router.replace("/")} />
    </ScreenContainer>
  );
}

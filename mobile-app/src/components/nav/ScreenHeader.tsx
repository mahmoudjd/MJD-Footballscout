import React from "react";
import { Stack } from "expo-router";
import { Platform, StyleSheet, View } from "react-native";
import PageHeader from "@/src/components/ui/PageHeader";
import { useColors } from "@/src/utils/useColors";

type Props = React.PropsWithChildren<{
  title: string;
  /** For screens with controls above their list: a small title, and the content starts below it. */
  fixed?: boolean;
}>;

/**
 * The title of a tab screen; `children` are icon buttons at its right. iOS shows
 * them in the native bar, where the large title shrinks while scrolling.
 */
export default function ScreenHeader({ title, fixed = false, children }: Props) {
  const colors = useColors();
  if (Platform.OS !== "ios") return <PageHeader title={title}>{children}</PageHeader>;
  const hasButtons = React.Children.toArray(children).length > 0;
  return (
    <Stack.Screen
      options={{
        title,
        headerTitle: title.toUpperCase(),
        headerLargeTitleEnabled: !fixed,
        headerRight: hasButtons ? () => <View style={styles.buttons}>{children}</View> : undefined,
        ...(fixed && { headerTransparent: false, headerStyle: { backgroundColor: colors.background } }),
      }}
    />
  );
}

const styles = StyleSheet.create({ buttons: { flexDirection: "row" } });

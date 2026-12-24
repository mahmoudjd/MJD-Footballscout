import React, { useState } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { Text } from "@/src/components/ui/Text";
import { fonts, radius } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

type Props = {
  image?: string | null;
  name: string;
  /** The width; the height follows from the format of the photos. */
  size?: number;
  style?: StyleProp<ViewStyle>;
};

/** Width by height of the Transfermarkt portraits, so a frame of this format shows them uncropped. */
const PORTRAIT_RATIO = 146 / 191;

/**
 * Heads are at the top of every source, so other formats are only cropped at the
 * sides or the bottom. Without a photo: the initials.
 */
export default function Portrait({ image, name, size = 42, style }: Props) {
  const colors = useColors();
  const [failed, setFailed] = useState<string>();
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ""].map((word) => word?.[0] ?? "").join("");
  const photo = image && image !== failed ? image : undefined;
  return (
    <View
      accessible={false}
      style={[
        styles.frame,
        { width: size, backgroundColor: colors.surfaceSoft, borderColor: colors.border },
        style,
      ]}
    >
      {photo ? (
        <Image
          source={photo}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="top"
          cachePolicy="memory-disk"
          transition={160}
          onError={() => setFailed(photo)}
        />
      ) : (
        <Text style={[styles.initials, { color: colors.badgeText }]}>{initials || "?"}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: PORTRAIT_RATIO, overflow: "hidden", alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: radius.sm },
  initials: { fontFamily: fonts.display, fontSize: 18, textTransform: "uppercase" },
});

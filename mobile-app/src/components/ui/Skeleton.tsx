import React, { useContext, useEffect, useState } from "react";
import { Animated, DimensionValue, LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Colors from "@/src/constants/Colors";
import { AppContext } from "@/src/context/AppContext";
import { useReducedMotion } from "@/src/utils/useReducedMotion";

type Props = {
  height: number;
  width?: DimensionValue;
  radius?: number;
  style?: StyleProp<ViewStyle>;
};

// A screen of placeholders shares one native animation and motion preference subscription.
// undefined means no group, null means Reduce Motion is on.
const Shimmer = React.createContext<Animated.Value | null | undefined>(undefined);

export function SkeletonGroup({ children }: React.PropsWithChildren) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(-1));

  useEffect(() => {
    if (reduced) return;
    progress.setValue(-1);
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration: 1100, useNativeDriver: true, isInteraction: false }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, progress]);

  return <Shimmer.Provider value={reduced ? null : progress}>{children}</Shimmer.Provider>;
}

export default function Skeleton(props: Props) {
  const group = useContext(Shimmer);
  if (group === undefined) return <SkeletonGroup><Block {...props} /></SkeletonGroup>;
  return <Block {...props} />;
}

function Block({ height, width = "100%", radius = 9, style }: Props) {
  const { isDark } = useContext(AppContext);
  const x = useContext(Shimmer);
  const [w, setW] = useState(0);
  const base = Colors[isDark ? "dark" : "light"].track;
  const highlight = isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.65)";
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  return (
    <View onLayout={onLayout} style={[{ height, width, borderRadius: radius, backgroundColor: base, overflow: "hidden" }, style]}>
      {x && w > 0 ? (
        <Animated.View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            transform: [{ translateX: x.interpolate({ inputRange: [-1, 1], outputRange: [-w, w] }) }],
          }}
        >
          <LinearGradient
            colors={["transparent", highlight, "transparent"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

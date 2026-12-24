import React, { useState } from "react";
import { LayoutChangeEvent, Pressable, StyleSheet, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Portrait from "@/src/components/ui/Portrait";
import { Text } from "@/src/components/ui/Text";
import { radius } from "@/src/constants/Theme";
import type { PlayerType, ShadowTeamAssignment, ShadowTeamSlot } from "@/src/data/Types";
import { getPlayerDisplayName } from "@/src/utils/playerDisplay";

type Props = {
  slots: ShadowTeamSlot[];
  assignments: ShadowTeamAssignment[];
  playersById: Map<string, PlayerType>;
  selectedSlotId: string;
  onSelectSlot: (slotId: string) => void;
};

const SLOT_WIDTH = 76;
const SLOT_HEIGHT = 88;
const EDGE = 8;
const LINE = "#ffffff60";

/**
 * A portrait pitch with the slots at the server's x/y percentages (goalkeeper at
 * the bottom). Its colours are the same in both themes: grass is grass.
 */
export default function FormationBoard({ slots, assignments, playersById, selectedSlotId, onSelectSlot }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onLayout = ({ nativeEvent }: LayoutChangeEvent) => setSize(nativeEvent.layout);
  const left = (x: number) =>
    Math.max(2, Math.min(size.width - SLOT_WIDTH - 2, (x / 100) * size.width - SLOT_WIDTH / 2));
  // The rows spread over the full height, so goalkeeper and defenders do not overlap.
  const rows = slots.map((slot) => slot.y);
  const first = Math.min(...rows);
  const top = (y: number) =>
    EDGE + ((y - first) / (Math.max(...rows) - first || 1)) * (size.height - SLOT_HEIGHT - 2 * EDGE);

  return (
    <LinearGradient colors={["#13694e", "#06412e"]} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.pitch}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {[0, 1, 2, 3, 4].map((stripe) => (
          <View key={stripe} style={[styles.stripe, { top: `${stripe * 20}%` }]} />
        ))}
        <View style={styles.field} />
        <View style={styles.halfway} />
        <View style={styles.circle} />
      </View>
      <View style={StyleSheet.absoluteFill} onLayout={onLayout}>
        {size.width > 0
          ? slots.map((slot) => {
              const ids = assignments.find((item) => item.slotId === slot.id)?.playerIds ?? [];
              const primary = playersById.get(ids[0]);
              const name = primary ? getPlayerDisplayName(primary) : "";
              const selected = slot.id === selectedSlotId;
              return (
                <Pressable
                  key={slot.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${slot.label}: ${name || "empty"}${ids.length > 1 ? `, ${ids.length - 1} more` : ""}`}
                  onPress={() => onSelectSlot(slot.id)}
                  style={[
                    styles.slot,
                    { left: left(slot.x), top: top(slot.y) },
                  ]}
                >
                  <View style={[styles.ring, selected && styles.selected]}>
                    {primary ? (
                      <Portrait image={primary.image} name={name} style={styles.face} />
                    ) : (
                      <View style={[styles.face, styles.empty]}><Ionicons name="add" size={22} color="#ffffff" /></View>
                    )}
                  </View>
                  <Text numberOfLines={1} style={[styles.label, selected && styles.selectedLabel]}>
                    {name ? name.split(/\s+/).at(-1) : slot.shortLabel}
                  </Text>
                </Pressable>
              );
            })
          : null}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  pitch: { width: "100%", height: 590, borderRadius: radius.lg, overflow: "hidden" },
  stripe: { position: "absolute", left: 0, right: 0, height: "10%", backgroundColor: "#ffffff0a" },
  field: { position: "absolute", top: 14, left: 14, right: 14, bottom: 14, borderWidth: 1, borderColor: LINE },
  halfway: { position: "absolute", top: "50%", left: 14, right: 14, height: 1, backgroundColor: LINE },
  circle: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 92,
    height: 92,
    marginLeft: -46,
    marginTop: -46,
    borderRadius: 46,
    borderWidth: 1,
    borderColor: LINE,
  },
  slot: { position: "absolute", width: SLOT_WIDTH, height: SLOT_HEIGHT, alignItems: "center", gap: 1 },
  ring: { borderWidth: 3, borderColor: "transparent", borderRadius: radius.md + 3 },
  selected: { borderColor: "#6fcfa3" },
  face: { width: 48, height: 62, borderRadius: radius.md, borderWidth: 2, borderColor: "#ffffff" },
  empty: { alignItems: "center", justifyContent: "center", borderStyle: "dashed", backgroundColor: "#02291c99" },
  label: {
    maxWidth: SLOT_WIDTH,
    overflow: "hidden",
    borderRadius: radius.xs,
    paddingHorizontal: 6,
    paddingVertical: 1,
    backgroundColor: "#02291cb3",
    color: "#ffffff",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  selectedLabel: { backgroundColor: "#6fcfa3", color: "#02291c" },
});

import React from "react";
import { StyleSheet, View } from "react-native";
import Skeleton, { SkeletonGroup } from "@/src/components/ui/Skeleton";

export default function HomeInsightsSkeleton() {
  return (
    <View accessible aria-busy={true} accessibilityRole="progressbar" accessibilityLabel="Loading overview">
      <SkeletonGroup>
        <View style={styles.stack}>
          <Skeleton height={36} width={210} />
          <View style={styles.row}>
            <Skeleton height={196} width={150} radius={12} />
            <Skeleton height={196} width={150} radius={12} />
          </View>
          <Skeleton height={26} width={180} />
          {[0, 1, 2, 3].map((row) => <Skeleton key={row} height={44} />)}
          <Skeleton height={86} radius={12} />
        </View>
      </SkeletonGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 18 },
  row: { flexDirection: "row", gap: 14, overflow: "hidden" },
});

import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import ScreenContainer from "./ScreenContainer";
import Skeleton, { SkeletonGroup } from "./Skeleton";

type Layout = "players" | "list" | "form" | "summary" | "squad" | "profile" | "auth";

type Props = {
  label: string;
  layout?: Layout;
  rows?: number;
};

function Row({ avatar }: { avatar: boolean }) {
  return (
    <View style={styles.row}>
      {avatar && <Skeleton height={46} width={46} radius={8} />}
      <View style={styles.copy}>
        <Skeleton height={14} width="72%" />
        <Skeleton height={11} width="46%" />
      </View>
      <Skeleton height={26} width={48} />
    </View>
  );
}

function Placeholders({ layout = "players", rows = 4 }: Omit<Props, "label">) {
  if (layout === "squad") {
    return (
      <>
        <Skeleton height={48} radius={12} />
        <View style={styles.pitch}>
          {[3, 3, 4, 1].map((count, index) => (
            <View style={styles.line} key={index}>
              {Array.from({ length: count }, (_, i) => <Skeleton key={i} width={42} height={42} radius={21} />)}
            </View>
          ))}
        </View>
      </>
    );
  }
  if (layout === "auth" || layout === "form") {
    return (
      <>
        {Array.from({ length: rows }, (_, i) => (
          <View style={styles.field} key={i}>
            <Skeleton width="34%" height={13} />
            <Skeleton height={50} radius={9} />
          </View>
        ))}
        <Skeleton height={46} radius={9} />
      </>
    );
  }
  return (
    <>
      {layout === "profile" && (
        <View style={styles.row}>
          <Skeleton height={102} width={88} radius={12} />
          <View style={styles.copy}>
            <Skeleton height={24} width="90%" />
            <Skeleton height={14} width="60%" />
            <Skeleton height={16} width="45%" />
          </View>
        </View>
      )}
      {(layout === "summary" || layout === "profile") && (
        <View style={styles.row}>
          {[0, 1, 2].map(key => <View style={styles.copy} key={key}><Skeleton height={76} radius={12} /></View>)}
        </View>
      )}
      {Array.from({ length: rows }, (_, i) => <Row key={i} avatar={layout === "players" || layout === "summary"} />)}
    </>
  );
}

export function LoadingSection({ label, layout, rows }: Props) {
  return (
    <View accessible accessibilityRole="progressbar" aria-busy={true}
      accessibilityLabel={label} style={styles.section}>
      <SkeletonGroup><Placeholders layout={layout} rows={rows} /></SkeletonGroup>
    </View>
  );
}

export default function LoadingState({ withTopInset = false, label, layout, rows }: Props & { withTopInset?: boolean }) {
  return (
    <ScreenContainer edgeToEdge withTopInset={withTopInset}>
      {/* A scroll view, because iOS moves its content below the native header. */}
      <ScrollView
        scrollEnabled={false}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.container}
      >
      <View accessible accessibilityRole="progressbar" aria-busy={true}
        accessibilityLabel={label} style={[styles.section, layout === "auth" && styles.auth]}>
        <SkeletonGroup>
          <Skeleton height={30} width="56%" />
          <Skeleton height={14} width="82%" />
          <Placeholders layout={layout} rows={rows} />
        </SkeletonGroup>
      </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 16 },
  auth: { maxWidth: 480, alignSelf: "center", marginVertical: "auto" },
  section: { width: "100%", gap: 16, paddingTop: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 5 },
  copy: { flex: 1, gap: 8 },
  field: { gap: 8 },
  pitch: { gap: 44, paddingVertical: 24 },
  line: { flexDirection: "row", justifyContent: "space-around" },
});

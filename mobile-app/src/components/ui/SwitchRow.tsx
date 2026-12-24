import React from "react";
import { StyleSheet, Switch, View } from "react-native";
import ListRow from "@/src/components/ui/ListRow";
import { Text } from "@/src/components/ui/Text";
import { typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

type Props = {
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  last?: boolean;
};

export default function SwitchRow({ title, subtitle, last, ...props }: Props) {
  const colors = useColors();
  return (
    <ListRow last={last}>
      <View style={styles.text}>
        <Text style={[typography.rowTitle, { color: colors.text }]}>{title}</Text>
        {subtitle ? <Text style={[typography.small, { color: colors.notification }]}>{subtitle}</Text> : null}
      </View>
      <Switch
        {...props}
        accessibilityLabel={title}
        trackColor={{ false: colors.track, true: colors.accent }}
        thumbColor="#ffffff"
      />
    </ListRow>
  );
}

const styles = StyleSheet.create({ text: { flex: 1, minWidth: 0, gap: 2 } });

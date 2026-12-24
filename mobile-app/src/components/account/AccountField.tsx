import React, { useContext } from "react";
import { StyleSheet, Text, TextInput, type TextInputProps } from "react-native";
import Colors from "@/src/constants/Colors";
import { radius } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";

type Props = TextInputProps & {
  label: string;
  /** Adds the distance to a field above. */
  spaced?: boolean;
};

export default function AccountField({ label, spaced, style, ...input }: Props) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  return (
    <>
      <Text style={[styles.label, { color: colors.text }, spaced ? styles.spaced : undefined]}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={colors.notification}
        style={[
          styles.input,
          { color: colors.text, borderColor: colors.border, backgroundColor: colors.card },
          style,
        ]}
        {...input}
      />
    </>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: "800", marginBottom: 6 },
  spaced: { marginTop: 12 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
  },
});

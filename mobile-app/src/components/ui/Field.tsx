import React from "react";
import { StyleSheet, type TextInputProps } from "react-native";
import { TextInput } from "@/src/components/ui/Text";
import { radius } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

/** A text field without a visible label: the placeholder names it, also for screen readers. */
export default function Field({ placeholder, style, ...props }: TextInputProps & { placeholder: string }) {
  const colors = useColors();
  return (
    <TextInput
      accessibilityLabel={placeholder}
      placeholder={placeholder}
      placeholderTextColor={colors.notification}
      {...props}
      style={[
        styles.input,
        props.multiline && styles.multiline,
        { color: colors.text, backgroundColor: colors.surfaceSoft },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: { minWidth: 0, minHeight: 48, borderRadius: radius.md, paddingHorizontal: 14, fontSize: 16 },
  multiline: { minHeight: 96, paddingVertical: 13, textAlignVertical: "top" },
});

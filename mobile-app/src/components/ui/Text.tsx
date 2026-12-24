import React from "react";
import {
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  type StyleProp,
  type TextStyle,
} from "react-native";
import { fonts } from "@/src/constants/Theme";

/** Every weight is a font file of its own, so `fontWeight` picks the family. */
function withFont(style: StyleProp<TextStyle>): TextStyle {
  const { fontWeight, ...rest } = StyleSheet.flatten(style) ?? {};
  if (rest.fontFamily) return rest;
  const weight = fontWeight === "bold" ? 700 : Number(fontWeight) || 400;
  const fontFamily =
    weight >= 700 ? fonts.bold : weight >= 600 ? fonts.semibold : weight >= 500 ? fonts.medium : fonts.regular;
  return { ...rest, fontFamily };
}

/** Drop-in replacement for the React Native component, set in Archivo. */
export function Text({ style, ...props }: React.ComponentProps<typeof NativeText>) {
  return <NativeText {...props} style={withFont(style)} />;
}

/** Drop-in replacement for the React Native component, set in Archivo. */
export function TextInput({ style, ...props }: React.ComponentProps<typeof NativeTextInput>) {
  return <NativeTextInput {...props} style={withFont(style)} />;
}

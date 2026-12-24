import React, { useState } from "react";
import { StyleSheet, View, type TextInputProps } from "react-native";
import Field from "@/src/components/ui/Field";
import IconButton from "@/src/components/ui/IconButton";
import { Text } from "@/src/components/ui/Text";
import { typography } from "@/src/constants/Theme";
import { useColors } from "@/src/utils/useColors";

type Props = TextInputProps & {
  label: string;
  /** Adds the distance to a field above. */
  spaced?: boolean;
};

/** A field with a visible label. Passwords get a button that shows them. */
export default function AccountField({ label, spaced, style, secureTextEntry, placeholder = "", ...input }: Props) {
  const colors = useColors();
  const [visible, setVisible] = useState(false);
  return (
    <View style={[styles.field, spaced && styles.spaced]}>
      <Text style={[typography.label, { color: colors.text }]}>{label}</Text>
      <View>
        <Field
          accessibilityLabel={label}
          placeholder={placeholder}
          {...input}
          secureTextEntry={secureTextEntry && !visible}
          style={[secureTextEntry && styles.password, style]}
        />
        {secureTextEntry ? (
          <View style={styles.toggle}>
            <IconButton
              icon={visible ? "eye-off-outline" : "eye-outline"}
              tone="notification"
              accessibilityLabel={visible ? "Hide password" : "Show password"}
              onPress={() => setVisible(!visible)}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 7 },
  spaced: { marginTop: 6 },
  password: { paddingRight: 48 },
  toggle: { position: "absolute", right: 2, top: 2 },
});

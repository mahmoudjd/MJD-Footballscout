import React, { useContext, useEffect, useState } from "react";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import CardSurface from "@/src/components/ui/CardSurface";
import Colors from "@/src/constants/Colors";
import { radius } from "@/src/constants/Theme";
import { AppContext } from "@/src/context/AppContext";
import { useAuth } from "@/src/context/AuthContext";
import { isBiometricEnabled, setBiometricEnabled } from "@/src/utils/authSessionStorage";

export default function BiometricCard() {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
  const { session } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    void isBiometricEnabled().then(setEnabled);
  }, []);

  const toggle = async (next: boolean) => {
    setIsBusy(true);
    try {
      if (await setBiometricEnabled(next, session)) {
        setEnabled(next);
      } else {
        Alert.alert(
          "Couldn't update",
          "Biometric unlock could not be changed. Make sure Face ID / fingerprint is set up on this device.",
        );
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <CardSurface style={styles.sectionCard}>
      <View style={[styles.toggleRow, { borderColor: colors.border, backgroundColor: colors.background }]}>
        <View style={styles.toggleText}>
          <Text style={[styles.toggleTitle, { color: colors.text }]}>Biometric unlock</Text>
          <Text style={[styles.toggleSubtitle, { color: colors.notification }]}>
            Require Face ID / fingerprint to open the app. Your sign-in stays locked in this device's secure
            keychain.
          </Text>
        </View>
        <Switch
          value={enabled}
          disabled={isBusy}
          onValueChange={toggle}
          trackColor={{ false: "#94a3b8", true: colors.tint }}
          thumbColor="#f8fafc"
        />
      </View>
    </CardSurface>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    gap: 10,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  toggleText: {
    flex: 1,
    minWidth: 0,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: "800",
  },
  toggleSubtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
  },
});

import React, { useEffect, useState } from "react";
import { Alert } from "react-native";
import SwitchRow from "@/src/components/ui/SwitchRow";
import { useAuth } from "@/src/context/AuthContext";
import { isBiometricEnabled, setBiometricEnabled } from "@/src/utils/authSessionStorage";

export default function BiometricCard() {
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
    <SwitchRow
      title="Biometric unlock"
      subtitle="Require Face ID / fingerprint to open the app. Your sign-in stays locked in this device's secure keychain."
      value={enabled}
      disabled={isBusy}
      onValueChange={toggle}
    />
  );
}

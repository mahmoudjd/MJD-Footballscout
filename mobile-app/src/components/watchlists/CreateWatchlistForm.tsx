import React, { useState } from "react";
import { Alert, StyleSheet } from "react-native";
import AppButton from "@/src/components/ui/AppButton";
import CardSurface from "@/src/components/ui/CardSurface";
import Field from "@/src/components/ui/Field";
import { useWatchlistMutations } from "@/src/queries/watchlists";
import { showError } from "@/src/utils/showError";

export default function CreateWatchlistForm({ onCreated }: { onCreated: (id: string) => void }) {
  const { create } = useWatchlistMutations();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const submit = () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Watchlist name is required.");
      return;
    }
    create.mutate(
      { name: name.trim(), description: description.trim() },
      {
        onSuccess: (created) => {
          setName("");
          setDescription("");
          onCreated(created._id);
          Alert.alert("Success", "Watchlist created.");
        },
        onError: (error) => showError("Error", error),
      },
    );
  };

  return (
    <CardSurface style={styles.form}>
      <Field value={name} onChangeText={setName} placeholder="Watchlist name" />
      <Field value={description} onChangeText={setDescription} placeholder="Description (optional)" />
      <AppButton label="Create watchlist" loading={create.isPending} onPress={submit} />
    </CardSurface>
  );
}

const styles = StyleSheet.create({ form: { gap: 14 } });

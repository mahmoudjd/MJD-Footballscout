import React, { useContext, useState } from "react";
import { Alert, StyleSheet, TextInput, View } from "react-native";
import AppButton from "@/src/components/ui/AppButton";
import Colors from "@/src/constants/Colors";
import { AppContext } from "@/src/context/AppContext";
import { useWatchlistMutations } from "@/src/queries/watchlists";
import { showError } from "@/src/utils/showError";

export default function CreateWatchlistForm({ onCreated }: { onCreated: (id: string) => void }) {
  const { isDark } = useContext(AppContext);
  const colors = Colors[isDark ? "dark" : "light"];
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
    <View
      style={[
        styles.createBox,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Watchlist name"
        placeholderTextColor={colors.notification}
        style={[
          styles.input,
          {
            color: colors.text,
            borderColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      />
      <TextInput
        value={description}
        onChangeText={setDescription}
        placeholder="Description (optional)"
        placeholderTextColor={colors.notification}
        style={[
          styles.input,
          {
            color: colors.text,
            borderColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      />
      <AppButton
        label="Create watchlist"
        icon="add"
        size="md"
        loading={create.isPending}
        disabled={create.isPending}
        onPress={submit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  createBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 10,
    marginBottom: 10,
    gap: 7,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 14,
  },
});

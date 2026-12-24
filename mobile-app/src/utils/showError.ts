import { Alert } from "react-native";

export function showError(title: string, error: unknown) {
  Alert.alert(title, error instanceof Error ? error.message : "Please try again");
}

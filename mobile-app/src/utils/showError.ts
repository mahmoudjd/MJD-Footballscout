import { Alert } from "react-native";

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Please try again";
}

export function showError(title: string, error: unknown) {
  Alert.alert(title, errorMessage(error));
}

import { useContext } from "react";
import Colors from "@/src/constants/Colors";
import { AppContext } from "@/src/context/AppContext";

export function useColors() {
  return Colors[useContext(AppContext).isDark ? "dark" : "light"];
}

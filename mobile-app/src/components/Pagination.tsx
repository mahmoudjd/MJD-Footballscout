import React, { useContext, useLayoutEffect } from "react";
import { View, Pressable, StyleSheet } from "react-native";
import { Text } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import Colors from "../constants/Colors";
import { AppContext } from "../context/AppContext";

type Props = {
  currentPage: number;
  totalPages: number;
  renderPlayerOfPage: (page: number) => void;
  isLoading?: boolean;
};

const Pagination = ({ currentPage, totalPages, renderPlayerOfPage, isLoading = false }: Props) => {
  const { isDark } = useContext(AppContext);

  useLayoutEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      renderPlayerOfPage(currentPage - 1);
    }
  }, [currentPage, totalPages, renderPlayerOfPage]);

  const colorKey = isDark ? "dark" : "light";
  const isPrevDisabled = currentPage <= 1 || isLoading;
  const isNextDisabled = currentPage >= totalPages || isLoading;

  return (
    <View style={styles.pagination}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous page"
        accessibilityState={{ disabled: isPrevDisabled }}
        onPress={() => renderPlayerOfPage(currentPage - 1)}
        disabled={isPrevDisabled}
        style={[
          styles.navButton,
          {
            borderColor: Colors[colorKey].border,
            backgroundColor: Colors[colorKey].card,
          },
          isPrevDisabled ? styles.disabled : undefined,
        ]}
      >
        <Ionicons name="chevron-back" size={16} color={Colors[colorKey].text} />
        <Text style={[styles.navButtonText, { color: Colors[colorKey].text }]}>Prev</Text>
      </Pressable>

      <View style={styles.page}>
        <Text style={{ color: Colors[colorKey].notification, fontSize: 13 }}>
          Page {currentPage} of {totalPages}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next page"
        accessibilityState={{ disabled: isNextDisabled }}
        onPress={() => renderPlayerOfPage(currentPage + 1)}
        disabled={isNextDisabled}
        style={[
          styles.navButton,
          {
            borderColor: Colors[colorKey].border,
            backgroundColor: Colors[colorKey].card,
          },
          isNextDisabled ? styles.disabled : undefined,
        ]}
      >
        <Text style={[styles.navButtonText, { color: Colors[colorKey].text }]}>Next</Text>
        <Ionicons name="chevron-forward" size={16} color={Colors[colorKey].text} />
      </Pressable>
    </View>
  );
};
export default Pagination;

const styles = StyleSheet.create({
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    width: "100%",
    paddingVertical: 14,
  },
  navButton: {
    minWidth: 88,
    height: 44,
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 9,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 2,
  },
  page: { flex: 1, alignItems: "center" },
  navButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  disabled: {
    opacity: 0.45,
  },
});

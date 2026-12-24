import Skeleton from "@/src/components/ui/Skeleton";
import { useContext, useState } from "react";
import { StyleSheet, View, Pressable } from "react-native";
import { TextInput } from "@/src/components/ui/Text";
import { Ionicons } from "@expo/vector-icons";
import { AppContext } from "@/src/context/AppContext";
import Colors from "@/src/constants/Colors";
import PressableScale from "@/src/components/ui/PressableScale";
import { radius } from "@/src/constants/Theme";

type Props = {
  value: string;
  loading?: boolean;
  autoFocus?: boolean;
  handleChange: (text: string) => void;
  handleSearch: () => void;
};
const SearchField = ({ value, loading = false, autoFocus = false, handleChange, handleSearch }: Props) => {
  const { isDark } = useContext(AppContext);
  const colorKey = isDark ? "dark" : "light";
  const colors = Colors[colorKey];
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.searchField}>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: focused ? colors.card : colors.surfaceSoft,
            borderColor: focused ? colors.tint : colors.surfaceSoft,
          },
        ]}
      >
        <Ionicons name="search-outline" size={18} color={focused ? colors.tint : colors.notification} />
        <TextInput
          style={[styles.input, { color: colors.text }]}
          placeholderTextColor={colors.notification}
          onChangeText={handleChange}
          value={value}
          placeholder="Search by player name"
          editable
          autoFocus={autoFocus}
          autoCorrect={false}
          autoCapitalize="none"
          maxLength={40}
          returnKeyType="search"
          onSubmitEditing={handleSearch}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {value ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => handleChange("")} hitSlop={14}>
            <Ionicons name="close-circle" size={17} color={colors.notification} />
          </Pressable>
        ) : null}
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={loading ? "Searching" : "Search"}
        accessibilityState={{ busy: loading, disabled: loading }}
        style={[
          styles.pressField,
          {
            backgroundColor: colors.accent,
          },
          loading ? { opacity: 0.7 } : null,
        ]}
        disabled={loading}
        onPress={handleSearch}
      >
        {loading ? (
          <Skeleton height={5} width={22} style={{ backgroundColor: colors.accentText }} />
        ) : (
          <Ionicons name="arrow-forward" size={18} color={colors.accentText} />
        )}
      </PressableScale>
    </View>
  );
};

const styles = StyleSheet.create({
  searchField: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  inputWrap: {
    height: 48,
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 2,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 0,
  },
  pressField: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default SearchField;

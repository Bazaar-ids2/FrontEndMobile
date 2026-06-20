import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, ThemeMode } from "@context/ThemeContext";
import { AppColors } from "@constants/colors";

const OPTIONS: {
  mode: ThemeMode;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { mode: "system", label: "Sistema", icon: "phone-portrait-outline" },
  { mode: "light", label: "Claro", icon: "sunny-outline" },
  { mode: "dark", label: "Oscuro", icon: "moon-outline" },
];

/**
 * Selector segmentado de tema: Sistema / Claro / Oscuro.
 * Lee y escribe la preferencia a través del ThemeContext.
 */
export const ThemeSelector = () => {
  const { mode, setMode, colors: COLORS } = useTheme();
  const styles = makeStyles(COLORS);

  return (
    <View style={styles.row}>
      {OPTIONS.map((opt) => {
        const active = mode === opt.mode;
        return (
          <Pressable
            key={opt.mode}
            onPress={() => setMode(opt.mode)}
            style={[styles.option, active && styles.optionActive]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`Tema ${opt.label}`}
          >
            <Ionicons
              name={opt.icon}
              size={18}
              color={active ? COLORS.onPrimary : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.label,
                { color: active ? COLORS.onPrimary : COLORS.textSecondary },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const makeStyles = (COLORS: AppColors) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      gap: 6,
      backgroundColor: COLORS.surfaceVariant,
      borderRadius: 12,
      padding: 4,
    },
    option: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 10,
      borderRadius: 9,
    },
    optionActive: {
      backgroundColor: COLORS.primary,
    },
    label: {
      fontSize: 13,
      fontWeight: "600",
    },
  });

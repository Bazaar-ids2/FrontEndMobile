import React, { useEffect, useState } from "react";
import { View, Text, Pressable, StyleSheet, LayoutChangeEvent } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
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
 *
 * La píldora activa se desliza con un resorte entre las opciones para que
 * el cambio de tema se sienta animado.
 */
export const ThemeSelector = () => {
  const { mode, setMode, colors: COLORS } = useTheme();
  const styles = makeStyles(COLORS);

  // Ancho útil de la pista (sin el padding) para posicionar la píldora.
  const [trackWidth, setTrackWidth] = useState(0);
  const segmentWidth = trackWidth > 0 ? trackWidth / OPTIONS.length : 0;
  const activeIndex = Math.max(
    0,
    OPTIONS.findIndex((opt) => opt.mode === mode)
  );

  const translateX = useSharedValue(0);
  useEffect(() => {
    translateX.value = withSpring(activeIndex * segmentWidth, {
      damping: 18,
      stiffness: 200,
    });
  }, [activeIndex, segmentWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    // Restamos el padding (4 a cada lado) para obtener el ancho de las celdas.
    setTrackWidth(e.nativeEvent.layout.width - 8);
  };

  return (
    <View style={styles.row} onLayout={handleLayout}>
      {segmentWidth > 0 && (
        <Animated.View
          style={[styles.indicator, { width: segmentWidth }, indicatorStyle]}
        />
      )}
      {OPTIONS.map((opt) => {
        const active = mode === opt.mode;
        return (
          <Pressable
            key={opt.mode}
            onPress={() => setMode(opt.mode)}
            style={styles.option}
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
      backgroundColor: COLORS.surfaceVariant,
      borderRadius: 12,
      padding: 4,
      position: "relative",
    },
    indicator: {
      position: "absolute",
      top: 4,
      bottom: 4,
      left: 4,
      borderRadius: 9,
      backgroundColor: COLORS.primary,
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
    label: {
      fontSize: 13,
      fontWeight: "600",
    },
  });

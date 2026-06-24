import React from "react";
import { StyleSheet, ViewStyle, StyleProp } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AnimatedPressable } from "./AnimatedPressable";

interface BackButtonProps {
  /** Custom press handler. Defaults to `router.back()`. */
  onPress?: () => void;
  /** Icon color. Defaults to white (for use over the orange header). */
  color?: string;
  /** Disable the button (e.g. while saving). */
  disabled?: boolean;
  /** Extra styles for the circular container. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Botón de "volver atrás" unificado para los headers de la app.
 *
 * Diseño consistente en todas las pantallas: círculo translúcido de 38x38
 * con la flecha blanca. Antes cada pantalla tenía su propia variante
 * (negra/chica en ventas, sin fondo en carrito, etc.).
 */
export const BackButton: React.FC<BackButtonProps> = ({
  onPress,
  color = "#ffffff",
  disabled = false,
  style,
}) => {
  const router = useRouter();
  return (
    <AnimatedPressable
      onPress={onPress ?? (() => router.back())}
      disabled={disabled}
      style={[styles.button, disabled && styles.disabled, style]}
      accessibilityRole="button"
      accessibilityLabel="Volver"
    >
      <Ionicons name="arrow-back" size={20} color={color} />
    </AnimatedPressable>
  );
};

const styles = StyleSheet.create({
  button: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.5,
  },
});

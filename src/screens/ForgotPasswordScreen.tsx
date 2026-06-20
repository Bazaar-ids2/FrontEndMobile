import { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { forgotPassword } from "../services/users";
import { API_BASE_URL, API_ENDPOINTS } from "../constants";
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";

export const ForgotPasswordScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Validación robusta: requiere usuario@dominio.tld (antes "algo@" pasaba).
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startCooldown = useCallback(() => {
    setCooldown(60);
    timerRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const handleSend = async () => {
    if (!isValidEmail || cooldown > 0) return;
    
    const cleanEmail = email.trim().toLowerCase();
    
    if (__DEV__) {
      console.log("[DEBUG] Sending forgot password for:", cleanEmail);
      console.log("[DEBUG] To URL:", `${API_BASE_URL}${API_ENDPOINTS.forgotPassword}`);
    }

    try {
      await forgotPassword(cleanEmail);
      setSent(true);
      startCooldown();
    } catch (error) {
      if (__DEV__) console.error("[DEBUG] Forgot password error:", error);
      setSent(true); 
      startCooldown();
    }
  };

  const handleResend = () => {
    if (cooldown > 0) return;
    // TODO: reenviar enlace
    startCooldown();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Top nav */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.topNav}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={20} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.topNavTitle}>Recuperá tu contraseña</Text>
        </View>
      </SafeAreaView>

      <View style={styles.scroll}>
        {!sent ? (
          // Estado 1: formulario de email
          <View style={styles.card}>
            <Text style={styles.cardTitle}>¿Olvidaste tu contraseña?</Text>
            <Text style={styles.cardSubtitle}>
              Te enviaremos un enlace para cambiarla.
            </Text>

            <Text style={styles.label}>Correo electrónico</Text>
            <TextInput
              style={styles.input}
              placeholder="tu@email.com"
              placeholderTextColor={COLORS.textTertiary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />

            <TouchableOpacity
              style={[
                styles.submitButton,
                !isValidEmail && styles.submitButtonDisabled,
              ]}
              activeOpacity={0.8}
              onPress={handleSend}
              disabled={!isValidEmail}
            >
              <Text style={styles.submitButtonText}>Enviar enlace</Text>
            </TouchableOpacity>
          </View>
        ) : (
          // Estado 2: confirmacion enviada
          <View style={styles.card}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark-circle" size={56} color={COLORS.success} />
            </View>
            <Text style={styles.sentText}>
              ¡Listo! Revisá tu correo para cambiar tu contraseña
            </Text>
            <TouchableOpacity
              style={[
                styles.resendButton,
                cooldown > 0 && styles.resendButtonDisabled,
              ]}
              activeOpacity={0.8}
              onPress={handleResend}
              disabled={cooldown > 0}
            >
              <Text style={styles.resendButtonText}>
                {cooldown > 0
                  ? `Reenviar en ${cooldown}s`
                  : "Reenviar enlace"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>← Volver al inicio de sesión</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topSafeArea: {
    backgroundColor: COLORS.primary,
  },
  topNav: {
    backgroundColor: COLORS.primary,
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  backButton: {
    position: "absolute",
    left: 16,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  topNavTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
    gap: 8,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 10,
    marginHorizontal: 16,
    marginTop: 35,
    paddingHorizontal: 24,
    paddingVertical: 23,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  cardSubtitle: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: "400",
    textAlign: "center",
    marginTop: 7,
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 11,
    fontWeight: "600",
    marginTop: 20,
    marginBottom: 7,
  },
  input: {
    backgroundColor: COLORS.gray[100],
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 6,
    height: 45,
    paddingHorizontal: 16,
    fontSize: 11,
    color: COLORS.textPrimary,
  },
  submitButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  checkCircle: {
    alignItems: "center",
    marginBottom: 16,
  },
  sentText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 20,
  },
  resendButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  resendButtonDisabled: {
    opacity: 0.5,
  },
  resendButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
  backLink: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
    marginTop: 8,
  },
});

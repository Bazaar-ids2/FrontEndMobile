import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { resetPassword } from "../services/users";
import { getErrorMessage } from "@utils/index";
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { useAppAlert } from "@context/AppAlertContext";

interface ResetPasswordScreenProps {
  token?: string;
}

export const ResetPasswordScreen = ({ token }: ResetPasswordScreenProps) => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const { showAlert } = useAppAlert();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const isValid = password.length >= 6 && password === confirmPassword && token;

  const handleReset = async () => {
    if (!isValid) {
      if (!token) showAlert({ type: "error", title: "Error", message: "Token de recuperación no válido." });
      else if (password.length < 6) showAlert({ type: "error", title: "Error", message: "La contraseña debe tener al menos 6 caracteres." });
      else showAlert({ type: "error", title: "Error", message: "Las contraseñas no coinciden." });
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, password);
      setSuccess(true);
    } catch (error: unknown) {
      showAlert({ type: "error", title: "No se pudo restablecer", message: getErrorMessage(error, "No se pudo restablecer la contraseña. El enlace puede haber expirado.") });
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Enlace de recuperación inválido o expirado.</Text>
        <TouchableOpacity onPress={() => router.replace("/login")}>
          <Text style={styles.backLink}>Volver al inicio</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.topNav}>
          <Text style={styles.topNavTitle}>Nueva Contraseña</Text>
        </View>
      </SafeAreaView>

      <View style={styles.scroll}>
        {!success ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Creá tu nueva contraseña</Text>
            <Text style={styles.cardSubtitle}>
              Ingresá una contraseña segura que no hayas usado antes.
            </Text>

            <Text style={styles.label}>Nueva contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor={COLORS.textTertiary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Text style={styles.label}>Confirmar contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Repetí tu contraseña"
              placeholderTextColor={COLORS.textTertiary}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />

            <TouchableOpacity
              style={[styles.submitButton, (!isValid || loading) && styles.submitButtonDisabled]}
              activeOpacity={0.8}
              onPress={handleReset}
              disabled={!isValid || loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.submitButtonText}>Restablecer contraseña</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark-circle" size={56} color={COLORS.success} />
            </View>
            <Text style={styles.sentText}>
              ¡Tu contraseña fue actualizada con éxito!
            </Text>
            <TouchableOpacity
              style={styles.submitButton}
              onPress={() => router.replace("/login")}
            >
              <Text style={styles.submitButtonText}>Ir a iniciar sesión</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: "center",
  },
  topSafeArea: {
    backgroundColor: COLORS.primary,
  },
  topNav: {
    backgroundColor: COLORS.primary,
    height: 56,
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
    marginTop: 20,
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
    marginBottom: 10,
  },
  errorText: {
    textAlign: "center",
    color: COLORS.error,
    fontSize: 15,
    marginBottom: 20,
  },
  backLink: {
    color: COLORS.primary,
    textAlign: "center",
    fontWeight: "600",
  },
});

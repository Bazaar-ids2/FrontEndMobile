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
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { resetPassword } from "../services/users";
import { getErrorMessage } from "@utils/index";

interface ResetPasswordScreenProps {
  token?: string;
}

export const ResetPasswordScreen = ({ token }: ResetPasswordScreenProps) => {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const isValid = password.length >= 6 && password === confirmPassword && token;

  const handleReset = async () => {
    if (!isValid) {
      if (!token) Alert.alert("Error", "Token de recuperación no válido.");
      else if (password.length < 6) Alert.alert("Error", "La contraseña debe tener al menos 6 caracteres.");
      else Alert.alert("Error", "Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, password);
      setSuccess(true);
    } catch (error: unknown) {
      Alert.alert("No se pudo restablecer", getErrorMessage(error, "No se pudo restablecer la contraseña. El enlace puede haber expirado."));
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
      <StatusBar style="light" backgroundColor="#c2410c" />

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
              placeholderTextColor="#78716c"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Text style={styles.label}>Confirmar contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Repetí tu contraseña"
              placeholderTextColor="#78716c"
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
              <Ionicons name="checkmark-circle" size={56} color="#2e7820" />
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
    justifyContent: "center",
  },
  topSafeArea: {
    backgroundColor: "#c2410c",
  },
  topNav: {
    backgroundColor: "#c2410c",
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
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 10,
    marginHorizontal: 16,
    marginTop: 35,
    paddingHorizontal: 24,
    paddingVertical: 23,
    elevation: 3,
  },
  cardTitle: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  cardSubtitle: {
    color: "#1c1917",
    fontSize: 11,
    textAlign: "center",
    marginTop: 7,
  },
  label: {
    color: "#1c1917",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 20,
    marginBottom: 7,
  },
  input: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 6,
    height: 45,
    paddingHorizontal: 16,
    fontSize: 11,
  },
  submitButton: {
    backgroundColor: "#c2410c",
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
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "500",
    textAlign: "center",
    marginBottom: 10,
  },
  errorText: {
    textAlign: "center",
    color: "#b91c1c",
    fontSize: 15,
    marginBottom: 20,
  },
  backLink: {
    color: "#c2410c",
    textAlign: "center",
    fontWeight: "600",
  },
});

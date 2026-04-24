import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInUp, FadeIn } from "react-native-reanimated";
import { AnimatedPressable } from "@components/AnimatedPressable";
import { registerUser } from "@services/users";
import { ApiRequestError } from "@services/api";
import { useAppAlert } from "@context/AppAlertContext";

type PasswordStrength = "none" | "low" | "medium" | "high";

const getPasswordChecks = (password: string) => ({
  minLength: password.length >= 8,
  hasUppercase: /[A-Z]/.test(password),
  hasLowercase: /[a-z]/.test(password),
  hasNumber: /\d/.test(password),
  hasSpecial: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
});

const getStrength = (password: string): PasswordStrength => {
  if (!password) return "none";
  const checks = getPasswordChecks(password);
  const passed = Object.values(checks).filter(Boolean).length;
  if (passed <= 1) return "low";
  if (passed <= 3) return "medium";
  return "high";
};

const strengthConfig: Record<
  Exclude<PasswordStrength, "none">,
  { label: string; color: string; progress: number }
> = {
  low: { label: "Baja", color: "#b91c1c", progress: 0.33 },
  medium: { label: "Media", color: "#d97706", progress: 0.66 },
  high: { label: "Alta", color: "#2e7820", progress: 1 },
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RegisterScreen = () => {
  const router = useRouter();
  const { showAlert } = useAppAlert();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);

  const strength = getStrength(password);
  const checks = getPasswordChecks(password);
  const isEmailValid = EMAIL_REGEX.test(email.trim());
  const passwordsMatch = password === confirmPassword;

  const isFormValid =
    name.trim().length > 0 &&
    isEmailValid &&
    checks.minLength &&
    checks.hasUppercase &&
    checks.hasLowercase &&
    checks.hasNumber &&
    checks.hasSpecial &&
    passwordsMatch &&
    confirmPassword.length > 0;

  const errors = {
    name: submitted && name.trim().length === 0,
    email: submitted && (!isEmailValid || email.trim().length === 0),
    confirmPassword: submitted && confirmPassword.length > 0 && !passwordsMatch,
    password: submitted && password.length > 0 && (
      !checks.minLength || !checks.hasUppercase || !checks.hasLowercase ||
      !checks.hasNumber || !checks.hasSpecial
    ),
  };

  const [isRegistering, setIsRegistering] = useState(false);

  const handleRegister = async () => {
    setSubmitted(true);
    setRegisterError(null);
    if (!isFormValid) return;

    setIsRegistering(true);
    try {
      await registerUser({
        name: name.trim(),
        email: email.trim(),
        password: password,
      });

      showAlert({
        type: "success",
        title: "¡Cuenta creada!",
        message: "Tu cuenta ha sido creada con éxito. Ahora podés iniciar sesión.",
        buttons: [{ text: "OK", onPress: () => router.replace("/login") }],
      });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 409) {
        setRegisterError("Ya existe una cuenta con este correo electrónico");
      } else if (error instanceof ApiRequestError || error instanceof Error) {
        const msg = error.message;
        setRegisterError(
          msg && typeof msg === "string" && msg.trim().length > 0
            ? msg
            : "Ocurrió un error al crear la cuenta"
        );
      } else {
        setRegisterError("Ocurrió un error al crear la cuenta");
      }
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Top nav */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.topNav}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={20} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.topNavTitle}>Crear cuenta</Text>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Form card */}
        <Animated.View
          entering={FadeInUp.delay(150).duration(450)}
          style={styles.card}
        >
          {registerError && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color="#b91c1c" />
              <Text style={styles.errorBannerText}>{registerError}</Text>
            </View>
          )}

          <Text style={styles.label}>Nombre completo</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            placeholder="Juan García"
            placeholderTextColor="#78716c"
            value={name}
            onChangeText={setName}
            autoComplete="name"
            autoCapitalize="words"
          />
          {errors.name && (
            <Text style={styles.fieldError}>El nombre es obligatorio</Text>
          )}

          <Text style={styles.label}>Correo electrónico</Text>
          <TextInput
            style={[styles.input, errors.email && styles.inputError]}
            placeholder="tu@email.com"
            placeholderTextColor="#78716c"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          {errors.email && (
            <Text style={styles.fieldError}>
              {email.trim().length === 0
                ? "El correo es obligatorio"
                : "Ingresá un correo válido"}
            </Text>
          )}

          <Text style={styles.label}>Contraseña</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="••••••••"
              placeholderTextColor="#78716c"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoComplete="new-password"
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? "eye-outline" : "eye-off-outline"}
                size={20}
                color="#78716c"
              />
            </TouchableOpacity>
          </View>

          {/* Strength bar */}
          {password.length > 0 && strength !== "none" && (
            <>
              <View style={styles.strengthBarBg}>
                <View
                  style={[
                    styles.strengthBarFill,
                    {
                      width: `${strengthConfig[strength].progress * 100}%`,
                      backgroundColor: strengthConfig[strength].color,
                    },
                  ]}
                />
              </View>

              <Text
                style={[
                  styles.strengthText,
                  { color: strengthConfig[strength].color },
                ]}
              >
                Fortaleza: {strengthConfig[strength].label}
              </Text>
            </>
          )}

          {/* Password requirements */}
          {password.length > 0 && (
            <View style={styles.checksContainer}>
              <Text style={styles.checksRow}>
                <CheckMark passed={checks.minLength} /> 8+ caracteres{"  "}
                <CheckMark passed={checks.hasUppercase} /> Mayúscula{"  "}
                <CheckMark passed={checks.hasLowercase} /> Minúscula
              </Text>
              <Text style={styles.checksRowCenter}>
                <CheckMark passed={checks.hasNumber} /> Número{"  "}
                <CheckMark passed={checks.hasSpecial} /> Símbolo especial
              </Text>
            </View>
          )}
          {errors.password && (
            <Text style={styles.fieldError}>
              La contraseña no cumple todos los requisitos indicados arriba
            </Text>
          )}

          <Text style={styles.label}>Repetir contraseña</Text>
          <View
            style={[
              styles.passwordContainer,
              errors.confirmPassword && styles.inputError,
            ]}
          >
            <TextInput
              style={styles.passwordInput}
              placeholder="••••••••"
              placeholderTextColor="#78716c"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showConfirmPassword}
              autoComplete="new-password"
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              <Ionicons
                name={showConfirmPassword ? "eye-outline" : "eye-off-outline"}
                size={20}
                color="#78716c"
              />
            </TouchableOpacity>
          </View>
          {confirmPassword.length > 0 && !passwordsMatch && (
            <Text style={styles.fieldError}>Las contraseñas no coinciden</Text>
          )}
          {confirmPassword.length > 0 && passwordsMatch && (
            <Text style={[styles.fieldError, { color: "#16a34a" }]}>✓ Las contraseñas coinciden</Text>
          )}

          <AnimatedPressable
            style={[styles.submitButton, (!isFormValid || isRegistering) && styles.submitButtonDisabled]}
            onPress={handleRegister}
            disabled={!isFormValid || isRegistering}
          >
            {isRegistering ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitButtonText}>Continuar</Text>
            )}
          </AnimatedPressable>
        </Animated.View>

        <Animated.View entering={FadeIn.delay(400).duration(400)}>
          <Text style={styles.terms}>
            Al registrarte aceptas los Términos y condiciones y la Política de
            privacidad
          </Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const CheckMark = ({ passed }: { passed: boolean }) => (
  <Text style={{ color: passed ? "#2e7820" : "#78716c" }}>
    {passed ? "✓" : "✗"}
  </Text>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
  },
  topSafeArea: {
    backgroundColor: "#c2410c",
  },
  topNav: {
    backgroundColor: "#c2410c",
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
  },
  scrollContent: {
    paddingBottom: 40,
    gap: 15,
  },
  card: {
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 16,
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 24,
    shadowColor: "#c2410c",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  label: {
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 7,
    marginTop: 14,
  },
  input: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 10,
    height: 48,
    paddingHorizontal: 16,
    fontSize: 14,
    color: "#1c1917",
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 10,
    height: 48,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    fontSize: 14,
    color: "#1c1917",
    height: "100%",
  },
  eyeButton: {
    paddingHorizontal: 12,
    height: "100%",
    justifyContent: "center",
  },
  strengthBarBg: {
    backgroundColor: "#fef3c7",
    borderRadius: 3,
    height: 5,
    marginTop: 10,
    overflow: "hidden",
  },
  strengthBarFill: {
    height: 5,
    borderRadius: 3,
  },
  strengthText: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  checksContainer: {
    backgroundColor: "#fef3c7",
    borderRadius: 6,
    marginTop: 14,
    alignItems: "center",
  },
  checksRow: {
    fontSize: 11,
    fontWeight: "500",
    lineHeight: 19,
    color: "#78716c",
  },
  checksRowCenter: {
    fontSize: 11,
    fontWeight: "500",
    lineHeight: 19,
    color: "#78716c",
    textAlign: "center",
  },
  inputError: {
    borderColor: "#c2410c",
  },
  fieldError: {
    color: "#c2410c",
    fontSize: 11,
    marginTop: 4,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fee2e2",
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  errorBannerText: {
    color: "#b91c1c",
    fontSize: 13,
    fontWeight: "500",
    flex: 1,
  },
  submitButton: {
    backgroundColor: "#c2410c",
    borderRadius: 12,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
    shadowColor: "#c2410c",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  terms: {
    color: "#78716c",
    fontSize: 11,
    lineHeight: 16.5,
    textAlign: "center",
    marginHorizontal: 58,
  },
});

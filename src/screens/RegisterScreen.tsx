import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInUp, FadeIn } from "react-native-reanimated";
import { Button } from "@components/Button";
import { TextInput } from "@components/TextInput";
import { ProgressBar } from "@components/ProgressBar";
import { registerUser } from "@services/users";
import { ApiRequestError } from "@services/api";
import { useAppAlert } from "@context/AppAlertContext";
import { getErrorMessage } from "@utils/index";
import { BORDER_RADIUS, AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { SPACING } from "@constants/spacing";
import { TEXT_STYLES } from "@constants/typography";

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

const makeStrengthConfig = (
  COLORS: AppColors
): Record<
  Exclude<PasswordStrength, "none">,
  { label: string; color: string; progress: number; variant: "error" | "warning" | "success" }
> => ({
  low: { label: "Baja", color: COLORS.error, progress: 0.33, variant: "error" },
  medium: { label: "Media", color: COLORS.warning, progress: 0.66, variant: "warning" },
  high: { label: "Alta", color: COLORS.success, progress: 1, variant: "success" },
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RegisterScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { showAlert } = useAppAlert();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);

  const strengthConfig = makeStrengthConfig(COLORS);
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
      } else {
        setRegisterError(getErrorMessage(error, "Ocurrió un error al crear la cuenta. Intentá de nuevo."));
      }
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: COLORS.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Top nav */}
      <SafeAreaView edges={["top"]} style={[styles.topSafeArea, { backgroundColor: COLORS.primary }]}>
        <View style={[styles.topNav, { backgroundColor: COLORS.primary }]}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        style={[styles.scroll, { backgroundColor: COLORS.background }]}
        contentContainerStyle={[styles.scrollContent, { backgroundColor: COLORS.background, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={FadeInUp.delay(100).duration(500)} style={styles.titleContainer}>
          <Text style={[TEXT_STYLES.displayMedium, { color: COLORS.primary, textAlign: "center" }]}>Crear cuenta</Text>
        </Animated.View>

        {/* Form card */}
        <Animated.View
          entering={FadeInUp.delay(150).duration(450)}
          style={[styles.card, { backgroundColor: COLORS.surface, borderColor: COLORS.gray[200] }]}
        >
          {registerError && (
            <View style={[styles.errorBanner, { backgroundColor: COLORS.errorLighter }]}>
              <Ionicons name="alert-circle" size={18} color={COLORS.error} />
              <Text style={[styles.errorBannerText, { color: COLORS.errorDark }]}>{registerError}</Text>
            </View>
          )}

          <TextInput
            label="Nombre completo"
            placeholder="Juan García"
            value={name}
            onChangeText={setName}
            autoComplete="name"
            autoCapitalize="words"
            error={errors.name ? "El nombre es obligatorio" : undefined}
          />

          <TextInput
            label="Correo electrónico"
            placeholder="tu@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={
              errors.email
                ? email.trim().length === 0
                  ? "El correo es obligatorio"
                  : "Ingresá un correo válido"
                : undefined
            }
          />

          <TextInput
            label="Contraseña"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
          />

          {/* Strength bar and requirements */}
          {password.length > 0 && strength !== "none" && (
            <>
              <ProgressBar 
                progress={strengthConfig[strength].progress * 100} 
                color={strengthConfig[strength].variant}
                height={6}
              />
              <Text
                style={[
                  TEXT_STYLES.captionSmall,
                  { color: strengthConfig[strength].color, marginTop: SPACING[2] },
                ]}
              >
                Fortaleza: {strengthConfig[strength].label}
              </Text>
            </>
          )}

          {/* Password requirements */}
          {password.length > 0 && (
            <View style={{ marginTop: SPACING[3] }}>
              <View style={styles.checksRow}>
                <CheckMark passed={checks.minLength} />
                <Text style={[TEXT_STYLES.captionSmall, { color: checks.minLength ? COLORS.success : COLORS.gray[500] }]}>
                  8+ caracteres
                </Text>
                <View style={{ flex: 1 }} />
                <CheckMark passed={checks.hasUppercase} />
                <Text style={[TEXT_STYLES.captionSmall, { color: checks.hasUppercase ? COLORS.success : COLORS.gray[500] }]}>
                  Mayúscula
                </Text>
              </View>
              <View style={[styles.checksRow, { marginTop: SPACING[2] }]}>
                <CheckMark passed={checks.hasLowercase} />
                <Text style={[TEXT_STYLES.captionSmall, { color: checks.hasLowercase ? COLORS.success : COLORS.gray[500] }]}>
                  Minúscula
                </Text>
                <View style={{ flex: 1 }} />
                <CheckMark passed={checks.hasNumber} />
                <Text style={[TEXT_STYLES.captionSmall, { color: checks.hasNumber ? COLORS.success : COLORS.gray[500] }]}>
                  Número
                </Text>
              </View>
              <View style={[styles.checksRow, { marginTop: SPACING[2] }]}>
                <CheckMark passed={checks.hasSpecial} />
                <Text style={[TEXT_STYLES.captionSmall, { color: checks.hasSpecial ? COLORS.success : COLORS.gray[500] }]}>
                  Símbolo especial
                </Text>
              </View>
            </View>
          )}
          
          {errors.password && (
            <Text style={[TEXT_STYLES.captionSmall, { color: COLORS.error, marginTop: SPACING[3] }]}>
              La contraseña no cumple todos los requisitos
            </Text>
          )}

          <TextInput
            label="Repetir contraseña"
            placeholder="••••••••"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoComplete="new-password"
            error={errors.confirmPassword}
          />
          {confirmPassword.length > 0 && !passwordsMatch && (
            <Text style={[TEXT_STYLES.captionSmall, { color: COLORS.error, marginTop: SPACING[2] }]}>
              Las contraseñas no coinciden
            </Text>
          )}
          {confirmPassword.length > 0 && passwordsMatch && (
            <Text style={[TEXT_STYLES.captionSmall, { color: COLORS.success, marginTop: SPACING[2] }]}>
              ✓ Las contraseñas coinciden
            </Text>
          )}

          <Button
            text={isRegistering ? "Registrando..." : "Continuar"}
            onPress={handleRegister}
            disabled={!isFormValid || isRegistering}
            variant="solid"
            color="primary"
            size="lg"
            fullWidth
            style={{ marginTop: SPACING[5] }}
          />
        </Animated.View>

        <Animated.View entering={FadeIn.delay(400).duration(400)}>
          <Text style={[TEXT_STYLES.captionSmall, { textAlign: "center", color: COLORS.gray[600], marginHorizontal: SPACING[4] }]}>
            Al registrarte aceptas los Términos y condiciones y la Política de privacidad
          </Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const CheckMark = ({ passed }: { passed: boolean }) => {
  const COLORS = useColors();
  return (
    <Text style={{ color: passed ? COLORS.success : COLORS.gray[400], fontWeight: "600" }}>
      {passed ? "✓" : "○"}
    </Text>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: { flex: 1 },
  topSafeArea: { flex: 0 },
  topNav: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING[4],
    position: "relative",
  },
  backButton: {
    position: "absolute",
    left: SPACING[4],
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingBottom: SPACING[5],
    gap: SPACING[3],
  },
  titleContainer: {
    paddingHorizontal: SPACING[4],
    marginBottom: SPACING[2],
    alignItems: "center",
  },
  card: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.xl,
    marginHorizontal: SPACING[4],
    marginTop: SPACING[4],
    paddingHorizontal: SPACING[4],
    paddingTop: SPACING[5],
    paddingBottom: SPACING[5],
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[2],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING[3],
    marginBottom: SPACING[3],
  },
  errorBannerText: {
    fontSize: 13,
    fontWeight: "500",
    flex: 1,
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.md,
    height: 48,
    paddingRight: SPACING[2],
  },
  eyeButton: {
    paddingHorizontal: SPACING[3],
    height: "100%",
    justifyContent: "center",
  },
  checksRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[2],
  },
});

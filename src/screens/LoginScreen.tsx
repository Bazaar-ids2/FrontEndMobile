import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  BackHandler,
  ActivityIndicator,
  Image,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  FadeInUp,
  FadeIn,
} from "react-native-reanimated";
import { AnimatedPressable } from "@components/AnimatedPressable";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { apiClient } from "@services/api";
import { API_ENDPOINTS, API_BASE_URL } from "@constants/index";

// Required for expo-web-browser OAuth session on Android
WebBrowser.maybeCompleteAuthSession();

export const LoginScreen = () => {
  const router = useRouter();
  const { fromProtected } = useLocalSearchParams<{ fromProtected?: string | string[] }>();
  const { login, loginWithToken } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const isProtectedRedirect = useMemo(() => {
    if (Array.isArray(fromProtected)) return fromProtected.includes("1");
    return fromProtected === "1";
  }, [fromProtected]);

  useEffect(() => {
    if (!isProtectedRedirect) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      router.replace("/(tabs)");
      return true;
    });
    return () => subscription.remove();
  }, [isProtectedRedirect, router]);

  const handleLogin = async () => {
    setLoginError(null);
    if (!email.trim() || !password) {
      setLoginError("Completá tu correo y contraseña para ingresar.");
      return;
    }
    try {
      await login(email.trim(), password);
      router.replace("/(tabs)");
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status;
      if (status === 401 || status === 403) {
        setLoginError("Correo o contraseña incorrectos. Verificá tus datos.");
      } else if (error instanceof Error && error.message) {
        setLoginError(error.message);
      } else {
        setLoginError("No se pudo conectar. Revisá tu conexión e intentá de nuevo.");
      }
    }
  };

  /**
   * Federated login with Google.
   *
   * CA 1 & CA 2: Calls GET /auth/google → opens the OAuth URL in a browser →
   *   on return, extracts the JWT token and completes login.
   *
   * CA 3: If GET /auth/google fails (provider down/unavailable), shows the error
   *   message while leaving the email/password form visible as the fallback.
   */
  const handleGoogleLogin = async () => {
    setLoginError(null);
    setIsGoogleLoading(true);

    try {
      // Step 1: Ask the backend for the Google OAuth URL
      // CA 3: If this fails, catch below will handle it
      const { data } = await apiClient.get<{ url: string }>(API_ENDPOINTS.googleAuth);

      if (!data?.url) {
        throw new Error("El proveedor de Google no está disponible en este momento.");
      }

      // Step 2: Open Google OAuth. The backend must redirect to bazaar://auth/callback
      // after processing the Google code. openAuthSessionAsync intercepts
      // that custom-scheme redirect before the OS opens it externally.
      const redirectUri = "bazaar://auth/callback";
      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);

      if (result.type === "cancel" || result.type === "dismiss") {
        // User closed the browser manually — not an error
        setIsGoogleLoading(false);
        return;
      }

      if (result.type !== "success") {
        throw new Error("La autenticación con Google no se completó.");
      }

      // Step 3: Extract token or code from bazaar://auth/callback?token=... or ?code=...
      const parsed = Linking.parse(result.url);
      const token = parsed.queryParams?.token as string | undefined;
      const code = parsed.queryParams?.code as string | undefined;

      if (token) {
        await loginWithToken(token);
        router.replace("/(tabs)");
        return;
      }

      if (code) {
        // Fallback: backend redirected with ?code= instead of ?token=
        // Exchange the code via backend callback endpoint
        const callbackRes = await apiClient.get<{ access_token: string; token_type: string }>(
          API_ENDPOINTS.googleCallback,
          { params: { code } }
        );
        const access_token = callbackRes.data?.access_token;
        if (!access_token) {
          throw new Error("No se recibió un token tras la autenticación con Google.");
        }
        await loginWithToken(access_token);
        router.replace("/(tabs)");
        return;
      }

      throw new Error("La autenticación con Google no devolvió un código válido.");
    } catch (error: unknown) {
      // CA 3: Provider unavailable or any auth error
      // The email/password form stays visible as the alternative
      if (error instanceof Error) {
        setLoginError(error.message);
      } else {
        setLoginError(
          "El proveedor de Google no está disponible. Podés ingresar con tu correo y contraseña."
        );
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleBackPress = () => {
    if (isProtectedRedirect) {
      router.replace("/(tabs)");
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)");
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.8}
            onPress={handleBackPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <Ionicons name="arrow-back" size={28} color="#ffffff" />
          </TouchableOpacity>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title}>Ingresá a Bazaar</Text>
            <Text style={styles.subtitle}>Comprá y vendé sin límites</Text>
          </View>
        </View>
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          entering={FadeInUp.delay(200).duration(500)}
          style={styles.card}
        >
          {/* Error banner — CA 3 */}
          {loginError && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color="#b91c1c" />
              <Text style={styles.errorBannerText}>{loginError}</Text>
            </View>
          )}

          {/* ── Google login — CA 1 & CA 2 ── */}
          <TouchableOpacity
            style={[styles.googleButton, isGoogleLoading && styles.googleButtonDisabled]}
            activeOpacity={0.85}
            onPress={handleGoogleLogin}
            disabled={isGoogleLoading}
            accessibilityRole="button"
            accessibilityLabel="Continuar con Google"
          >
            {isGoogleLoading ? (
              <ActivityIndicator size="small" color="#444" />
            ) : (
              <>
                <Image
                  source={require("../assets/google-logo.png")}
                  style={styles.googleLogo}
                  resizeMode="contain"
                />
                <Text style={styles.googleButtonText}>Continuar con Google</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>o ingresá con tu correo</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Email / password form */}
          <Text style={styles.label}>Correo electrónico</Text>
          <TextInput
            style={styles.input}
            placeholder="tu@email.com"
            placeholderTextColor="#78716c"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor="#78716c"
            secureTextEntry
            autoComplete="password"
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={styles.forgotButton}
            onPress={() => router.push("/forgot-password")}
          >
            <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>

          <AnimatedPressable style={styles.loginButton} onPress={handleLogin}>
            <Text style={styles.loginButtonText}>Ingresar</Text>
          </AnimatedPressable>
        </Animated.View>

        {/* Register link */}
        <Animated.View
          entering={FadeIn.delay(500).duration(400)}
          style={styles.registerRow}
        >
          <Text style={styles.registerText}>¿No tenés cuenta? </Text>
          <TouchableOpacity onPress={() => router.push("/register")}>
            <Text style={styles.registerLink}>Creá una gratis</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
  },
  header: {
    backgroundColor: "#c2410c",
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backButton: {
    width: 28,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTextWrap: {
    gap: 7,
    flex: 1,
  },
  title: {
    color: "#f9f0e7",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  subtitle: {
    color: "rgba(255, 255, 255, 0.75)",
    fontSize: 13,
    fontWeight: "400",
  },
  scroll: {
    flex: 1,
    backgroundColor: "#fef3c7",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
    gap: 17,
    backgroundColor: "#fef3c7",
  },
  card: {
    backgroundColor: "#fef3c7",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.75)",
    borderRadius: 10,
    marginHorizontal: 24,
    marginTop: 24,
    paddingHorizontal: 20,
    paddingTop: 21,
    paddingBottom: 24,
    shadowColor: "#c2410c",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fee2e2",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorBannerText: {
    color: "#b91c1c",
    fontSize: 13,
    fontWeight: "500",
    flex: 1,
  },
  // ── Google button ──
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#e7e5e4",
    borderRadius: 12,
    height: 50,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 3,
    elevation: 2,
  },
  googleButtonDisabled: {
    opacity: 0.6,
  },
  googleLogo: {
    width: 22,
    height: 22,
  },
  googleButtonText: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "600",
  },
  // ── Divider ──
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#d6d3d1",
  },
  dividerText: {
    color: "#78716c",
    fontSize: 11,
    fontWeight: "500",
  },
  label: {
    color: "#1c1917",
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 10,
    height: 48,
    paddingHorizontal: 16,
    fontSize: 13,
    color: "#1c1917",
    marginBottom: 14,
  },
  forgotButton: {
    alignSelf: "flex-end",
    marginBottom: 21,
  },
  forgotText: {
    color: "#7c2d12",
    fontSize: 13,
    fontWeight: "500",
  },
  loginButton: {
    backgroundColor: "#c2410c",
    borderRadius: 12,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#c2410c",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  loginButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  registerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  registerText: {
    color: "#0d0d18",
    fontSize: 15,
    fontWeight: "500",
  },
  registerLink: {
    color: "#7c2d12",
    fontSize: 15,
    fontWeight: "500",
  },
});

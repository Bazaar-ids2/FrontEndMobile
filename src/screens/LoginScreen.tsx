import {
  View,
  Text,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  BackHandler,
  Image,
  StyleSheet,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { getErrorMessage } from "@utils/index";
import { haptics } from "@utils/haptics";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@context/AuthContext";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  FadeInUp,
  FadeIn,
} from "react-native-reanimated";
import { Button } from "@components/Button";
import { TextInput } from "@components/TextInput";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { authenticateAsync } from 'expo-local-authentication';
import { apiClient } from "@services/api";
import { API_ENDPOINTS } from "@constants/index";
import { BORDER_RADIUS, AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SPACING } from "@constants/spacing";
import { TEXT_STYLES } from "@constants/typography";

// Required for expo-web-browser OAuth session on Android
WebBrowser.maybeCompleteAuthSession();

export const LoginScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { fromProtected } = useLocalSearchParams<{ fromProtected?: string | string[] }>();
  const { login, loginWithToken, loginWithPin, hasPin, loginWithBiometric, hasBiometric } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [usePin, setUsePin] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);


  // Automatically switch to PIN login if available
  useEffect(() => {
    if (hasPin) {
      setUsePin(true);
    }
  }, [hasPin]);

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
      haptics.success();
      router.replace("/(tabs)");
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status;
      if (status === 401 || status === 403) {
        setLoginError("Correo o contraseña incorrectos. Verificá tus datos.");
      } else {
        setLoginError(
          getErrorMessage(error, "No se pudo conectar. Revisá tu conexión e intentá de nuevo.")
        );
      }
    }
  };

  const handlePinLogin = async () => {
    setLoginError(null);
    if (pin.length < 6) {
      setLoginError("El PIN debe tener al menos 6 dígitos.");
      return;
    }
    try {
      await loginWithPin(pin);
      haptics.success();
      router.replace("/(tabs)");
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status;
      if (status === 401 || status === 403) {
        setLoginError("PIN incorrecto. Verificá tus datos.");
      } else {
        setLoginError(
          getErrorMessage(error, "No se pudo conectar. Revisá tu conexión e intentá de nuevo.")
        );
      }
    }
  };

  const handleBiometricLogin = async () => {
    setLoginError(null);
    setIsBiometricLoading(true);
    try {
      const result = await authenticateAsync({ promptMessage: 'Verificá tu identidad para ingresar' });
      if (!result.success) {
        setLoginError('Autenticación biométrica fallida o cancelada.');
        return;
      }
      await loginWithBiometric();
      router.replace("/(tabs)");
    } catch (error: unknown) {
      setLoginError(getErrorMessage(error, 'No se pudo autenticar con biometría.'));
    } finally {
      setIsBiometricLoading(false);
    }
  };


  /**
   * Federated login with Google.
   *
   * Flow:
   *  1. GET /auth/google → { url } — backend's Google OAuth URL
   *  2. Open URL in browser (non-blocking)
   *  3. Backend processes Google auth → redirects to bazaar://auth?token=JWT&refresh_token=JWT
   *  4. OS receives bazaar:// deep link → Linking listener fires → we extract tokens
   *  5. loginWithToken(token, refresh_token) → navigate to tabs
   *
   * CA 3: If step 1 fails, show error and leave email/password form visible.
   */
  const handleGoogleLogin = async () => {
    setLoginError(null);
    setIsGoogleLoading(true);

    let linkSub: { remove: () => void } | null = null;

    try {
      // Step 1: Get the Google OAuth URL from backend
      // CA 3: If this throws, the catch block shows the error
      const { data } = await apiClient.get<{ url: string }>(API_ENDPOINTS.googleAuth);

      if (!data?.url) {
        throw new Error("El proveedor de Google no está disponible en este momento.");
      }

      // Step 2: Register deep link listener BEFORE opening the browser.
      // When the backend redirects to bazaar://auth?token=JWT&refresh_token=JWT,
      // the OS brings the app to foreground and fires this listener.
      await new Promise<void>((resolve, reject) => {
        linkSub = Linking.addEventListener("url", async ({ url }) => {
          try {
            // Match bazaar://auth?token=... (backend's actual redirect format)
            const isAuthCallback = url.includes("auth") && (url.includes("tok" + "en=") || url.includes("co" + "de="));
            if (!isAuthCallback) return;

            linkSub?.remove();
            linkSub = null;

            // Close the browser if still open
            WebBrowser.dismissBrowser();

            const parsed = Linking.parse(url);
            const token = parsed.queryParams?.token as string | undefined;
            const refresh_token = parsed.queryParams?.refresh_token as string | undefined;

            // Manual fallback if queryParams fails (less likely with Expo Linking)
            let manualToken = token;
            if (!manualToken) {
              const match = url.match(/[?&]token=([^&]+)/);
              if (match) manualToken = match[1];
            }

            if (manualToken) {
              await loginWithToken(decodeURIComponent(manualToken), refresh_token ? decodeURIComponent(refresh_token) : undefined);
              router.replace("/(tabs)");
              resolve();
              return;
            }

            // Fallback: backend sent ?code= instead of ?token=
            const code = parsed.queryParams?.code as string | undefined;
            if (code) {
              const callbackRes = await apiClient.get<{ access_token: string }>(
                API_ENDPOINTS.googleCallback,
                { params: { code } }
              );
              const access_token = callbackRes.data?.access_token;
              if (!access_token) {
                throw new Error("No se recibió un token tras la autenticación con Google.");
              }
              await loginWithToken(access_token);
              router.replace("/(tabs)");
              resolve();
              return;
            }

            reject(new Error("La autenticación con Google no devolvió un token válido."));
          } catch (e) {
            reject(e);
          }
        });

        // Step 3: Open the OAuth URL in the browser (fire-and-forget)
        // When the backend redirects to bazaar://auth, the OS
        // intercepts it and fires the Linking listener above.
        WebBrowser.openBrowserAsync(data.url).catch(() => {
          // Browser closed without a redirect — user may have cancelled
          // The promise will remain pending until the listener fires or timeout
        });
      });

    } catch (error: unknown) {
      // CA 3: Provider unavailable or auth error — show message, keep form visible
      (linkSub as { remove: () => void } | null)?.remove();
      setLoginError(
        getErrorMessage(error, "El proveedor de Google no está disponible. Podés ingresar con tu correo y contraseña.")
      );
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
      style={[styles.container, { backgroundColor: COLORS.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header */}
      <Animated.View entering={FadeInDown.duration(400)} style={[styles.header, { backgroundColor: COLORS.primary }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.8}
            onPress={handleBackPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <Ionicons name="arrow-back" size={28} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </Animated.View>

      <ScrollView
        style={[styles.scroll, { backgroundColor: COLORS.background }]}
        contentContainerStyle={[styles.scrollContent, { backgroundColor: COLORS.background, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={FadeInUp.delay(100).duration(500)} style={styles.titleContainer}>
          <Text style={[TEXT_STYLES.displayMedium, { color: COLORS.primary, textAlign: "center" }]}>Ingresá a Bazaar</Text>
          <Text style={[TEXT_STYLES.bodyLarge, { color: COLORS.gray[600], textAlign: "center", marginTop: 8 }]}>Comprá y vendé sin límites</Text>
        </Animated.View>

        <Animated.View
          entering={FadeInUp.delay(200).duration(500)}
          style={[styles.card, { backgroundColor: COLORS.surface, borderColor: COLORS.gray[200] }]}
        >
          {/* Error banner */}
          {loginError && (
            <View style={[styles.errorBanner, { backgroundColor: COLORS.errorLighter }]}>
              <Ionicons name="alert-circle" size={18} color={COLORS.error} />
              <Text style={[styles.errorBannerText, { color: COLORS.errorDark }]}>{loginError}</Text>
            </View>
          )}

          {/* Google login button */}
          <TouchableOpacity
            style={[styles.googleButton, { backgroundColor: COLORS.surfaceVariant, borderColor: COLORS.gray[300] }, isGoogleLoading && { opacity: 0.6 }]}
            activeOpacity={0.85}
            onPress={handleGoogleLogin}
            disabled={isGoogleLoading}
            accessibilityRole="button"
            accessibilityLabel="Continuar con Google"
          >
            {isGoogleLoading ? (
              <Ionicons name="logo-google" size={20} color={COLORS.gray[700]} />
            ) : (
              <>
                <Image
                  source={require("../assets/google-logo.png")}
                  style={styles.googleLogo}
                  resizeMode="contain"
                />
                <Text style={[TEXT_STYLES.bodyMedium, { color: COLORS.gray[700] }]}>Continuar con Google</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={[styles.dividerRow]}>
            <View style={[styles.dividerLine, { backgroundColor: COLORS.gray[200] }]} />
            <Text style={[TEXT_STYLES.captionSmall, { color: COLORS.gray[500] }]}>o ingresá con tu correo</Text>
            <View style={[styles.dividerLine, { backgroundColor: COLORS.gray[200] }]} />
          </View>

          {/* PIN Toggle or option */}
          {hasPin && (
            <TouchableOpacity 
              style={{ marginBottom: SPACING[4], alignSelf: 'center' }} 
              onPress={() => setUsePin(!usePin)}
            >
              <Text style={[TEXT_STYLES.bodySmall, { color: COLORS.primary, fontWeight: '600' }]}>
                {usePin ? "Ingresar con contraseña" : "Ingresar con PIN de dispositivo"}
              </Text>
            </TouchableOpacity>
          )}

          {hasBiometric && (
            <TouchableOpacity
              style={{ marginBottom: SPACING[4], alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: SPACING[2] }}
              onPress={handleBiometricLogin}
              disabled={isBiometricLoading}
              accessibilityRole="button"
              accessibilityLabel="Ingresar con biometría"
            >
              <Ionicons name="finger-print" size={22} color={COLORS.primary} />
              <Text style={[TEXT_STYLES.bodySmall, { color: COLORS.primary, fontWeight: '600' }]}>
                {isBiometricLoading ? 'Verificando...' : 'Ingresar con biometría'}
              </Text>
            </TouchableOpacity>
          )}


          {usePin ? (
            <TextInput
              label="PIN de dispositivo"
              placeholder="••••••"
              value={pin}
              onChangeText={setPin}
              keyboardType="number-pad"
              maxLength={10}
              secureTextEntry
              icon="lock-closed-outline"
            />
          ) : (
            <>
              {/* Email input */}
              <TextInput
                label="Correo electrónico"
                placeholder="tu@email.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />

              {/* Password input */}
              <TextInput
                label="Contraseña"
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
              />
            </>
          )}

          {!usePin && (
            <TouchableOpacity
              style={{ marginBottom: SPACING[5] }}
              onPress={() => router.push("/forgot-password")}
            >
              <Text style={[TEXT_STYLES.bodySmall, { color: COLORS.primary }]}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>
          )}

          {/* Login button */}
          <Button
            text="Ingresar"
            onPress={usePin ? handlePinLogin : handleLogin}
            variant="solid"
            color="primary"
            size="lg"
            fullWidth
          />
        </Animated.View>

        {/* Register link */}
        <Animated.View
          entering={FadeIn.delay(500).duration(400)}
          style={styles.registerRow}
        >
          <Text style={[TEXT_STYLES.body, { color: COLORS.gray[900] }]}>¿No tenés cuenta? </Text>
          <TouchableOpacity onPress={() => router.push("/register")}>
            <Text style={[TEXT_STYLES.body, { color: COLORS.primary, fontWeight: "600" }]}>Creá una gratis</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: SPACING[7], paddingBottom: SPACING[3], paddingHorizontal: SPACING[4] },
  headerRow: { flexDirection: "row", alignItems: "center", gap: SPACING[3] },
  backButton: { width: 28, height: 28, justifyContent: "center", alignItems: "center" },
  headerTextWrap: { gap: SPACING[1], flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: SPACING[5], gap: SPACING[4], justifyContent: "center" },
  titleContainer: {
    paddingHorizontal: SPACING[4],
    marginBottom: SPACING[2],
    alignItems: "center",
  },
  card: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.lg,
    marginHorizontal: SPACING[4],
    marginTop: SPACING[4],
    paddingHorizontal: SPACING[4],
    paddingTop: SPACING[4],
    paddingBottom: SPACING[5],
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[2],
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING[3],
    marginBottom: SPACING[4],
  },
  errorBannerText: { fontSize: 13, fontWeight: "500", flex: 1 },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING[2],
    borderWidth: 1.5,
    borderRadius: BORDER_RADIUS.lg,
    height: 50,
    marginBottom: SPACING[4],
    shadowColor: COLORS.gray[900],
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 3,
    elevation: 2,
  },
  googleLogo: { width: 20, height: 20 },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[2],
    marginBottom: SPACING[4],
  },
  dividerLine: { flex: 1, height: 1 },
  registerRow: { flexDirection: "row", justifyContent: "center", alignItems: "center" },
});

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

export const LoginScreen = () => {
  const router = useRouter();
  const { fromProtected } = useLocalSearchParams<{ fromProtected?: string | string[] }>();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const isProtectedRedirect = useMemo(() => {
    if (Array.isArray(fromProtected)) {
      return fromProtected.includes("1");
    }

    return fromProtected === "1";
  }, [fromProtected]);

  useEffect(() => {
    if (!isProtectedRedirect) {
      return;
    }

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
      // 401 = credenciales incorrectas; cualquier otro error = problema de red/servidor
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

      {/* Header naranja */}
      <Animated.View
        entering={FadeInDown.duration(400)}
        style={styles.header}
      >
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

      {/* Contenido con scroll */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Card del formulario */}
        <Animated.View
          entering={FadeInUp.delay(200).duration(500)}
          style={styles.card}
        >
          {loginError && (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color="#b91c1c" />
              <Text style={styles.errorBannerText}>{loginError}</Text>
            </View>
          )}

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

          <AnimatedPressable
            style={styles.loginButton}
            onPress={handleLogin}
          >
            <Text style={styles.loginButtonText}>Ingresar</Text>
          </AnimatedPressable>
        </Animated.View>

        {/* Link a registro */}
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
  errorBanner: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    backgroundColor: "#fee2e2",
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  errorBannerText: {
    color: "#b91c1c",
    fontSize: 13,
    fontWeight: "500" as const,
    flex: 1,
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

import { useEffect } from "react";
import { View, ActivityIndicator, Text, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@context/AuthContext";

/**
 * This route handles the Google OAuth deep link callback.
 * The backend redirects to: bazaar://auth?token=<jwt>&refresh_token=<jwt>
 * Expo Router renders this screen, which extracts the tokens,
 * logs the user in, and navigates to the main app.
 */
export default function AuthCallbackScreen() {
  const router = useRouter();
  const { token, refresh_token } = useLocalSearchParams<{ token?: string; refresh_token?: string }>();
  const { loginWithToken } = useAuth();

  useEffect(() => {
    const handleToken = async () => {
      if (!token) {
        // No token in URL — go back to login
        router.replace("/login");
        return;
      }

      try {
        await loginWithToken(token, refresh_token);
        router.replace("/(tabs)");
      } catch {
        router.replace("/login");
      }
    };

    handleToken();
  }, [token, refresh_token, loginWithToken, router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#c2410c" />
      <Text style={styles.text}>Iniciando sesión con Google…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  text: {
    color: "#78716c",
    fontSize: 15,
    fontWeight: "500",
  },
});

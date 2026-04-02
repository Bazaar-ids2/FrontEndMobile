import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../src/context/AuthContext";

export default function ProfileTab() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Mi perfil</Text>
        <Text style={styles.subtitle}>Ingresá para ver tu perfil</Text>
        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => router.push("/login")}
        >
          <Text style={styles.loginButtonText}>Ingresar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mi perfil</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  title: {
    color: "#1c1917",
    fontSize: 18,
    fontWeight: "700",
  },
  subtitle: {
    color: "#78716c",
    fontSize: 14,
    marginTop: 8,
  },
  loginButton: {
    backgroundColor: "#c2410c",
    borderRadius: 6,
    paddingHorizontal: 32,
    paddingVertical: 12,
    marginTop: 20,
  },
  loginButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});

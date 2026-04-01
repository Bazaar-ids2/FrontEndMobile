import { View, Image, Text, StyleSheet } from "react-native";
import { useEffect } from "react";
import { useRouter } from "expo-router";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const bazaarLogo = require("@assets/images/bazar-logo.jpeg");

export const LoadingScreen = () => {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/(tabs)");
    }, 2000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Image source={bazaarLogo} style={styles.logo} resizeMode="contain" />

        <Text style={styles.slogan}>Comprá. Vendé. Conectate.</Text>

        <View style={styles.dots}>
          <View style={[styles.dot, styles.dotActive]} />
          <View style={[styles.dot, styles.dotInactive]} />
          <View style={[styles.dot, styles.dotInactive]} />
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.version}>v1.0.0</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#c2410c",
    justifyContent: "space-between",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 117,
    height: 137,
  },
  slogan: {
    color: "#f9f0e7",
    fontFamily: "Inter",
    fontSize: 20,
    fontWeight: "600",
    marginTop: 18,
  },
  dots: {
    flexDirection: "row",
    gap: 8,
    marginTop: 41,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: "#ffffff",
  },
  dotInactive: {
    backgroundColor: "rgba(255, 255, 255, 0.35)",
  },
  footer: {
    alignItems: "center",
    paddingBottom: 16,
  },
  version: {
    color: "rgba(255, 255, 255, 0.3)",
    fontFamily: "Inter",
    fontSize: 11,
    fontWeight: "400",
  },
});

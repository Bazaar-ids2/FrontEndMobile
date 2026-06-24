import { useEffect } from "react";
import * as Linking from "expo-linking";
import { Stack } from "expo-router";
import { AuthProvider } from "@context/AuthContext";
import { CartProvider } from "@context/CartContext";
import { AppAlertProvider } from "@context/AppAlertContext";
import { ThemeProvider, useTheme } from "@context/ThemeContext";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useNotifications } from "@hooks/useNotifications";

function NotificationWrapper() {
  useNotifications();
  return null;
}

function ThemedStack() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        animationDuration: 250,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}

export default function RootLayout() {
  // ... existing handleDeepLink logic ...
  useEffect(() => {
    const handleDeepLink = (event: { url: string }) => {
      // No logueamos la URL/params completos: el callback OAuth incluye el token.
      try {
        const parsed = Linking.parse(event.url);
        if (__DEV__) console.log("[DeepLink] Parsed path:", parsed.path);
      } catch (e) {
        if (__DEV__) console.warn("[DeepLink] Error parsing deep link");
      }
    };

    const subscription = Linking.addEventListener("url", handleDeepLink);

    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink({ url });
      }
    });

    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AppAlertProvider>
          <AuthProvider>
            <NotificationWrapper />
            <CartProvider>
              <ThemedStack />
            </CartProvider>
          </AuthProvider>
        </AppAlertProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

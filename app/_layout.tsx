import { useEffect } from "react";
import * as Linking from "expo-linking";
import { Stack } from "expo-router";
import { AuthProvider } from "@context/AuthContext";
import { CartProvider } from "@context/CartContext";
import { AppAlertProvider } from "@context/AppAlertContext";
import { ToastProvider } from "@context/ToastContext";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useNotifications } from "@hooks/useNotifications";

function NotificationWrapper() {
  useNotifications();
  return null;
}

export default function RootLayout() {
  // ... existing handleDeepLink logic ...
  useEffect(() => {
    const handleDeepLink = (event: { url: string }) => {
      console.log("[DeepLink] Received URL:", event.url);
      try {
        const parsed = Linking.parse(event.url);
        console.log("[DeepLink] Parsed path:", parsed.path, "params:", JSON.stringify(parsed.queryParams));
      } catch (e) {
        console.warn("[DeepLink] Error parsing URL:", e);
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
			<AppAlertProvider>
				<ToastProvider>
					<AuthProvider>
						<NotificationWrapper />
						<CartProvider>
							<Stack
								screenOptions={{
									headerShown: false,
									animation: "slide_from_right",
									animationDuration: 250,
									contentStyle: { backgroundColor: "#fef3c7" },
								}}
							/>
						</CartProvider>
					</AuthProvider>
				</ToastProvider>
			</AppAlertProvider>
		</GestureHandlerRootView>
	);
}

import { Stack } from "expo-router";
import { AuthProvider } from "@context/AuthContext";
import { CartProvider } from "@context/CartContext";
import { AppAlertProvider } from "@context/AppAlertContext";
import { GestureHandlerRootView } from "react-native-gesture-handler";
export default function RootLayout() {
	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			<AppAlertProvider>
				<AuthProvider>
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
			</AppAlertProvider>
		</GestureHandlerRootView>
	);
}

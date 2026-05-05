import { CheckoutScreen } from "@screens/CheckoutScreen";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";

export default function Checkout() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    // Capture any potential ID parameter from Mercado Pago or our backend
    const orderId = params.orderId || params.external_reference || params.preference_id;
    
    if (orderId) {
      console.log("[Checkout ROUTE] Redirecting to order:", orderId);
      setIsRedirecting(true);
      
      // Small delay to ensure navigation is ready
      const timer = setTimeout(() => {
        router.replace(`/order-detail/${orderId}`);
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [params.orderId, params.external_reference, params.preference_id, router]);

  if (isRedirecting) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fef3c7" }}>
        <ActivityIndicator size="large" color="#c2410c" />
      </View>
    );
  }

  return <CheckoutScreen />;
}

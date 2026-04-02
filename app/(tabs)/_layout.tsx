import { useCallback, useEffect } from "react";
import { Tabs, usePathname, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";

const PROTECTED_TABS = ["cart", "orders", "sales"];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();

  const redirectToLogin = useCallback(() => {
    router.replace({ pathname: "/login", params: { fromProtected: "1" } });
  }, [router]);

  useEffect(() => {
    if (isAuthenticated) {
      return;
    }

    const currentTab = pathname.split("/").pop();
    if (PROTECTED_TABS.includes(currentTab || "")) {
      redirectToLogin();
    }
  }, [isAuthenticated, pathname, redirectToLogin]);

  const getProtectedTabListeners = useCallback(
    (tabName: string) => ({
      tabPress: (event: { preventDefault: () => void }) => {
        if (!isAuthenticated && PROTECTED_TABS.includes(tabName)) {
          event.preventDefault();
          redirectToLogin();
        }
      },
    }),
    [isAuthenticated, redirectToLogin]
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#c2410c",
        tabBarInactiveTintColor: "#78716c",
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopWidth: 1,
          borderTopColor: "#e7e5e4",
          height: 52 + Math.max(insets.bottom, 8),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "500",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "Explorar",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        listeners={getProtectedTabListeners("cart")}
        options={{
          title: "Carrito",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cart-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        listeners={getProtectedTabListeners("orders")}
        options={{
          title: "Órdenes",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bag-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="sales"
        listeners={getProtectedTabListeners("sales")}
        options={{
          title: "Ventas",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="briefcase-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}


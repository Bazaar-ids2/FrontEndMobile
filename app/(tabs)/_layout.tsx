import { useCallback, useEffect, useRef } from "react";
import { Tabs, usePathname, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";

const PROTECTED_TABS = ["cart", "orders", "sales"];

const AnimatedTabIcon = ({
  name,
  color,
  size,
  focused,
}: {
  name: keyof typeof Ionicons.glyphMap;
  color: string;
  size: number;
  focused: boolean;
}) => {
  const scale = useSharedValue(1);
  const prevFocused = useRef(focused);

  useEffect(() => {
    if (focused && !prevFocused.current) {
      scale.value = withSpring(1.2, { damping: 8, stiffness: 200 }, () => {
        scale.value = withSpring(1, { damping: 10, stiffness: 150 });
      });
    }
    prevFocused.current = focused;
  }, [focused]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Ionicons name={name} size={size} color={color} />
    </Animated.View>
  );
};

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
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name="home-outline" size={size} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "Explorar",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name="search-outline" size={size} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        listeners={getProtectedTabListeners("cart")}
        options={{
          title: "Carrito",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name="cart-outline" size={size} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        listeners={getProtectedTabListeners("orders")}
        options={{
          title: "Órdenes",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name="bag-outline" size={size} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="sales"
        listeners={getProtectedTabListeners("sales")}
        options={{
          title: "Ventas",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon name="briefcase-outline" size={size} color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

import { useCallback, useEffect, useRef } from "react";
import { View, StyleSheet, Text, useWindowDimensions } from "react-native";
import { Tabs, usePathname, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { useCart } from "@context/CartContext";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
} from "react-native-reanimated";

const PROTECTED_TABS = ["cart", "orders", "sales"];

type IconName = keyof typeof Ionicons.glyphMap;

const ICON_MAP: Record<string, { outline: IconName; filled: IconName }> = {
  index: { outline: "home-outline", filled: "home" },
  search: { outline: "search-outline", filled: "search" },
  cart: { outline: "cart-outline", filled: "cart" },
  orders: { outline: "bag-outline", filled: "bag" },
  sales: { outline: "briefcase-outline", filled: "briefcase" },
};

const AnimatedTabIcon = ({
  tabName,
  color,
  size,
  focused,
  badge,
}: {
  tabName: string;
  color: string;
  size: number;
  focused: boolean;
  badge?: number;
}) => {
  const scale = useSharedValue(1);
  const dotWidth = useSharedValue(focused ? 16 : 0);
  const dotOpacity = useSharedValue(focused ? 1 : 0);
  const prevFocused = useRef(focused);

  useEffect(() => {
    if (focused && !prevFocused.current) {
      // Bounce on selection
      scale.value = withSpring(1.18, { damping: 8, stiffness: 250 }, () => {
        scale.value = withSpring(1, { damping: 12, stiffness: 180 });
      });
    }

    dotWidth.value = withTiming(focused ? 16 : 0, {
      duration: 250,
      easing: Easing.out(Easing.quad),
    });
    dotOpacity.value = withTiming(focused ? 1 : 0, {
      duration: 200,
    });

    prevFocused.current = focused;
  }, [dotOpacity, dotWidth, focused, scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const dotStyle = useAnimatedStyle(() => ({
    width: dotWidth.value,
    opacity: dotOpacity.value,
  }));

  const icons = ICON_MAP[tabName] ?? ICON_MAP.index;
  const iconName = focused ? icons.filled : icons.outline;

  return (
    <View style={tabStyles.iconContainer}>
      <Animated.View style={iconStyle}>
        <Ionicons name={iconName} size={size} color={color} />
        {badge != null && badge > 0 && (
          <View style={tabStyles.badge}>
            <Text style={tabStyles.badgeText}>
              {badge > 9 ? "9+" : badge}
            </Text>
          </View>
        )}
      </Animated.View>
      <Animated.View style={[tabStyles.activeDot, dotStyle]} />
    </View>
  );
};

const tabStyles = StyleSheet.create({
  iconContainer: {
    alignItems: "center",
    gap: 6,
  },
  activeDot: {
    height: 2,
    borderRadius: 1,
    backgroundColor: "#c2410c",
    marginTop: 1,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: "#ef4444",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: "#ffffff",
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "700",
  },
});

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { width, height } = useWindowDimensions();
  const { isAuthenticated } = useAuth();
  const { itemCount } = useCart();
  const isCompactDevice = width < 390 || height < 780;
  const tabBarHeight = (isCompactDevice ? 90 : 84) + Math.max(insets.bottom, 10);
  const tabLabelSize = isCompactDevice ? 10 : 11;
  const tabLabelTopMargin = isCompactDevice ? 2 : 4;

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
        tabBarInactiveTintColor: "#a8a29e",
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopWidth: 0,
          height: tabBarHeight,
          paddingBottom: Math.max(insets.bottom, 12),
          paddingTop: 12,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 8,
        },
        tabBarLabelStyle: {
          fontSize: tabLabelSize,
          fontWeight: "600",
          marginTop: tabLabelTopMargin,
          lineHeight: tabLabelSize + 2,
          paddingBottom: 2,
        },
        tabBarItemStyle: {
          paddingTop: 6,
          paddingBottom: 10,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon tabName="index" size={size} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "Explorar",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon tabName="search" size={size} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        listeners={getProtectedTabListeners("cart")}
        options={{
          title: "Carrito",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon
              tabName="cart"
              size={size}
              color={color}
              focused={focused}
              badge={isAuthenticated ? itemCount : undefined}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        listeners={getProtectedTabListeners("orders")}
        options={{
          title: "Órdenes",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon tabName="orders" size={size} color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="sales"
        listeners={getProtectedTabListeners("sales")}
        options={{
          title: "Ventas",
          tabBarIcon: ({ color, size, focused }) => (
            <AnimatedTabIcon tabName="sales" size={size} color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

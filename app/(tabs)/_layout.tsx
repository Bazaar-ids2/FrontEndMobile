import { useCallback, useEffect, useRef } from "react";
import { View, StyleSheet, Text, useWindowDimensions, ColorValue } from "react-native";
import { Tabs, usePathname, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { useCart } from "@context/CartContext";
import { useColors } from "@context/ThemeContext";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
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

// --- Icon only component (renders icon + optional badge) ---
const AnimatedTabIcon = ({
  tabName,
  color,
  size,
  focused,
  badge,
  badgeBorderColor,
}: {
  tabName: string;
  color: ColorValue;
  size: number;
  focused: boolean;
  badge?: number;
  badgeBorderColor?: string;
}) => {
  const scale = useSharedValue(1);
  const prevFocused = useRef(focused);

  useEffect(() => {
    if (focused && !prevFocused.current) {
      scale.value = withSpring(1.18, { damping: 8, stiffness: 250 }, () => {
        scale.value = withSpring(1, { damping: 12, stiffness: 180 });
      });
    }
    prevFocused.current = focused;
  }, [focused, scale]);

  // Bounce the badge whenever the count goes up (e.g. añadir al carrito).
  const badgeScale = useSharedValue(1);
  const prevBadge = useRef(badge);
  useEffect(() => {
    if (badge != null && prevBadge.current != null && badge > prevBadge.current) {
      badgeScale.value = withSequence(
        withSpring(1.45, { damping: 6, stiffness: 280 }),
        withSpring(1, { damping: 12, stiffness: 200 })
      );
    }
    prevBadge.current = badge;
  }, [badge, badgeScale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  const icons = ICON_MAP[tabName] ?? ICON_MAP.index;
  const iconName = focused ? icons.filled : icons.outline;

  return (
    <Animated.View style={[tabStyles.iconWrapper, iconStyle]}>
      <Ionicons name={iconName} size={size} color={color} />
      {badge != null && badge > 0 && (
        <Animated.View style={[tabStyles.badge, badgeBorderColor ? { borderColor: badgeBorderColor } : null, badgeStyle]}>
          <Text style={tabStyles.badgeText}>
            {badge > 9 ? "9+" : badge}
          </Text>
        </Animated.View>
      )}
    </Animated.View>
  );
};

// --- Label + animated indicator dot component ---
const AnimatedTabLabel = ({
  label,
  focused,
  color,
}: {
  label: string;
  focused: boolean;
  color: ColorValue;
}) => {
  const dotWidth = useSharedValue(focused ? 18 : 0);
  const dotOpacity = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    dotWidth.value = withTiming(focused ? 18 : 0, {
      duration: 250,
      easing: Easing.out(Easing.quad),
    });
    dotOpacity.value = withTiming(focused ? 1 : 0, { duration: 200 });
  }, [dotOpacity, dotWidth, focused]);

  const dotStyle = useAnimatedStyle(() => ({
    width: dotWidth.value,
    opacity: dotOpacity.value,
  }));

  return (
    <View style={tabStyles.labelContainer}>
      <Text
        numberOfLines={1}
        allowFontScaling={false}
        style={[tabStyles.labelText, { color }]}
      >
        {label}
      </Text>
      <Animated.View style={[tabStyles.activeDot, { backgroundColor: color }, dotStyle]} />
    </View>
  );
};

const tabStyles = StyleSheet.create({
  iconWrapper: {
    alignItems: "center",
    justifyContent: "center",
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
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "700",
  },
  labelContainer: {
    alignItems: "center",
    gap: 2,
    paddingTop: 2,
  },
  labelText: {
    fontSize: 10,
    fontWeight: "600",
    lineHeight: 12,
    textAlign: "center",
  },
  activeDot: {
    height: 2,
    borderRadius: 1,
  },
});

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const { width, height } = useWindowDimensions();
  const { isAuthenticated } = useAuth();
  const { itemCount } = useCart();
  const COLORS = useColors();
  const isCompactDevice = width < 390 || height < 780;
  const tabBarHeight = (isCompactDevice ? 88 : 82) + Math.max(insets.bottom, 10);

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
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textTertiary,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopWidth: 0,
          height: tabBarHeight,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 10,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 8,
        },
        tabBarItemStyle: {
          paddingVertical: 0,
          justifyContent: "center",
          alignItems: "center",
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
          tabBarLabel: ({ color, focused }) => (
            <AnimatedTabLabel label="Inicio" focused={focused} color={color} />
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
          tabBarLabel: ({ color, focused }) => (
            <AnimatedTabLabel label="Explorar" focused={focused} color={color} />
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
              badgeBorderColor={COLORS.surface}
            />
          ),
          tabBarLabel: ({ color, focused }) => (
            <AnimatedTabLabel label="Carrito" focused={focused} color={color} />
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
          tabBarLabel: ({ color, focused }) => (
            <AnimatedTabLabel label="Órdenes" focused={focused} color={color} />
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
          tabBarLabel: ({ color, focused }) => (
            <AnimatedTabLabel label="Ventas" focused={focused} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

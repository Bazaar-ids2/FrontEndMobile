import React, { useState, useCallback, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { getUnreadNotificationsCount } from "@services/notifications";
import { useAuth } from "@context/AuthContext";
import { notificationEventEmitter } from "@services/notificationEvents";
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSequence, 
  withTiming, 
  withRepeat 
} from "react-native-reanimated";

interface NotificationBellProps {
  color?: string;
  size?: number;
}

export const NotificationBell = ({ color = "#ffffff", size = 22 }: NotificationBellProps) => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Animation value
  const rotation = useSharedValue(0);

  const wiggle = useCallback(() => {
    rotation.value = withSequence(
      withTiming(-15, { duration: 60 }),
      withRepeat(withTiming(15, { duration: 120 }), 5, true),
      withTiming(0, { duration: 60 })
    );
  }, [rotation]);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const count = await getUnreadNotificationsCount();
      if (__DEV__) {
        console.log(`[NotificationBell] Unread count fetched: ${count}`);
      }
      setUnreadCount(count);
    } catch (error) {
      console.warn("[NotificationBell] Error fetching unread count:", error);
    }
  }, [isAuthenticated]);

  useFocusEffect(
    useCallback(() => {
      fetchUnreadCount();
    }, [fetchUnreadCount])
  );

  useEffect(() => {
    const unsubscribe = notificationEventEmitter.on('received', () => {
      // Delay feedback by 10 seconds so it's visible after native notification banner disappears
      setTimeout(() => {
        setUnreadCount(prev => prev + 1);
        wiggle();
      }, 10000);
    });
    return unsubscribe;
  }, [wiggle]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <TouchableOpacity 
      onPress={() => router.push("/notifications")}
      style={styles.container}
    >
      <Animated.View style={animatedStyle}>
        <Ionicons name="notifications-outline" size={size} color={color} />
      </Animated.View>
      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText} numberOfLines={1}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    position: "relative",
    padding: 2,
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    zIndex: 10,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: "bold",
    textAlign: "center",
    includeFontPadding: false,
  },
});

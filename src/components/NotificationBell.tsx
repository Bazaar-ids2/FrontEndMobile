import React, { useState, useCallback, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { getUnreadNotificationsCount } from "@services/notifications";
import { useAuth } from "@context/AuthContext";
import { notificationEventEmitter } from "@services/notificationEvents";
import { COLORS } from "@constants/index";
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
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "relative",
    padding: 2,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: COLORS.primary, // Match header background or provide as prop if needed
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "bold",
  },
});

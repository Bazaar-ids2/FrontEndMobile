import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { getUnreadNotificationsCount } from "@services/notifications";
import { useAuth } from "@context/AuthContext";

interface NotificationBellProps {
  color?: string;
  size?: number;
}

export const NotificationBell = ({ color = "#ffffff", size = 22 }: NotificationBellProps) => {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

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

  return (
    <TouchableOpacity 
      onPress={() => router.push("/notifications")}
      style={styles.container}
    >
      <Ionicons name="notifications-outline" size={size} color={color} />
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
    backgroundColor: "#ef4444",
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: "#c2410c", // Match header background or provide as prop if needed
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "bold",
  },
});

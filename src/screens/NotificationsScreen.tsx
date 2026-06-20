import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState, useCallback } from "react";
import { 
  getUserNotifications, 
  updateNotificationStatus,
  markAllNotificationsAsRead
} from "@services/notifications";
import { NotificationData } from "@/types";
import { AppColors, getStatusColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { useAppAlert } from "@context/AppAlertContext";

type NotifIconConf = { name: keyof typeof Ionicons.glyphMap; color: string; bg: string };

const makeNotificationIcons = (COLORS: AppColors): Record<string, NotifIconConf> => {
  const s = getStatusColors(COLORS);
  return {
    order_status_changed: { name: "bag-outline", color: s.primary.fg, bg: s.primary.bg },
    low_stock: { name: "warning-outline", color: s.warning.fg, bg: s.warning.bg },
    low_stock_in_wishlist: { name: "heart-outline", color: s.error.fg, bg: s.error.bg },
    general: { name: "information-circle-outline", color: s.info.fg, bg: s.info.bg },
  };
};

export const NotificationsScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const NOTIFICATION_ICON = makeNotificationIcons(COLORS);
  const { showAlert } = useAppAlert();
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchInitialNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const limit = 20;
      // 1. Fetch metadata (use page 1)
      const initialRes = await getUserNotifications(1, limit);
      const { totalPages } = initialRes;

      if (totalPages <= 0) {
        setNotifications([]);
        setHasMore(false);
        setPage(1);
        return;
      }

      // 2. If only one page, we already have the data (but reverse it to show newest first)
      if (totalPages === 1) {
        setNotifications([...initialRes.data].reverse());
        setPage(1);
        setHasMore(false);
      } else {
        // 3. If multiple pages, fetch the LAST page specifically
        const lastPageRes = await getUserNotifications(totalPages, limit);
        setNotifications([...lastPageRes.data].reverse());
        setPage(totalPages);
        setHasMore(totalPages > 1);
      }
    } catch (error) {
      console.error("[Notifications] Error fetching initial:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore || loading) return;

    setLoadingMore(true);
    try {
      const prevPage = page - 1;
      if (prevPage < 1) {
        setHasMore(false);
        return;
      }

      const limit = 20;
      const response = await getUserNotifications(prevPage, limit);
      // Reverse current batch so newer items within the page stay on top
      const reversedData = [...response.data].reverse();
      
      setNotifications((prev) => [...prev, ...reversedData]);
      setPage(prevPage);
      setHasMore(prevPage > 1);
    } catch (error) {
      console.error("[Notifications] Error loading more:", error);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchInitialNotifications();
  }, [fetchInitialNotifications]);

  const onRefresh = useCallback(() => {
    fetchInitialNotifications(true);
  }, [fetchInitialNotifications]);

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, status: "read" })));
    } catch (error) {
      console.error("[Notifications] Error marking all as read:", error);
      showAlert({ type: "error", title: "Error", message: "No se pudieron marcar todas como leídas." });
    }
  };

  const handlePress = async (item: NotificationData) => {
    // Mark as read in background
    if (item.status !== "read") {
      try {
        await updateNotificationStatus(item._id, "read");
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, status: "read" } : n))
        );
      } catch (err) {
        console.warn("[Notifications] Error marking as read:", err);
      }
    }

    // Navigate
    const { category, metadata } = item;
    switch (category) {
      case "order_status_changed":
        if (metadata.orderId) {
          router.push(`/order-detail/${metadata.orderId}`);
        }
        break;
      case "low_stock":
        if (metadata.productId) {
          router.push(`/product/${metadata.productId}`);
        }
        break;
      case "low_stock_in_wishlist": {
        const pid = metadata.productId || (metadata.productid as string);
        if (pid) {
          router.push(`/product/${pid}`);
        }
        break;
      }
      default:
        // Already on notifications list
        break;
    }
  };

  const unreadCount = notifications.filter((n) => n.status !== "read").length;

  const renderNotification = ({ item }: { item: NotificationData }) => {
    const isRead = item.status === "read";
    const iconConf = NOTIFICATION_ICON[item.category] || NOTIFICATION_ICON.general;
    
    return (
      <TouchableOpacity
        style={[styles.notifRow, !isRead && styles.notifRowUnread]}
        activeOpacity={0.7}
        onPress={() => handlePress(item)}
      >
        <View style={[styles.notifIcon, { backgroundColor: iconConf.bg }]}>
          <Ionicons name={iconConf.name} size={20} color={iconConf.color} />
        </View>
        <View style={styles.notifContent}>
          <View style={styles.notifHeader}>
            <Text
              style={[
                styles.notifTitle,
                !isRead && styles.notifTitleUnread,
              ]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            {!isRead && <View style={styles.unreadDot} />}
          </View>
          <Text style={styles.notifBody} numberOfLines={2}>
            {item.body}
          </Text>
          {item.createdAt && (
            <Text style={styles.notifDate}>
              {new Date(item.createdAt).toLocaleDateString()}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBack}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Notificaciones</Text>
          {unreadCount > 0 ? (
            <TouchableOpacity onPress={handleMarkAllAsRead} style={styles.headerAction}>
              <Ionicons name="checkmark-done-outline" size={22} color="#ffffff" />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 22 }} />
          )}
        </View>
      </SafeAreaView>

      {/* Unread count */}
      {unreadCount > 0 && (
        <View style={styles.unreadBanner}>
          <Text style={styles.unreadBannerText}>
            {unreadCount} {unreadCount === 1 ? "nueva" : "nuevas"}
          </Text>
        </View>
      )}

      {/* List */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={notifications}
          renderItem={renderNotification}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} tintColor={COLORS.primary} />
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={COLORS.primary} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons
                name="notifications-off-outline"
                size={48}
                color={COLORS.gray[400]}
              />
              <Text style={styles.emptyText}>No tenés notificaciones</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  topSafeArea: {
    backgroundColor: COLORS.primary,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerBack: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "600",
  },
  headerAction: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadBanner: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  unreadBannerText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "600",
  },
  listContent: {
    paddingBottom: 20,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginLeft: 66,
  },
  notifRow: {
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  notifRowUnread: {
    backgroundColor: COLORS.primaryContainer,
  },
  notifIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  notifContent: {
    flex: 1,
    gap: 2,
  },
  notifHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  notifTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "400",
    flex: 1,
  },
  notifTitleUnread: {
    fontWeight: "600",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },
  notifBody: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  notifDate: {
    color: COLORS.textTertiary,
    fontSize: 11,
    marginTop: 2,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: "center",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

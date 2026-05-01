import { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { getOrdersBySeller } from "@services/orders";
import { getSellerListings } from "@services/products";
import type { OrderApi, OrderApiStatus } from "@/types";

const ORDER_STATUS_CONFIG: Record<
  OrderApiStatus,
  { label: string; color: string; bg: string }
> = {
  PENDING_PAYMENT: { label: "Pendiente", color: "#d97706", bg: "#fef3c7" },
  CONFIRMED: { label: "Confirmada", color: "#2e7820", bg: "#d9f99d" },
  IN_PREPARATION: { label: "En preparación", color: "#c2410c", bg: "#fff7ed" },
  SHIPPED: { label: "Enviada", color: "#2563eb", bg: "#dbeafe" },
  DELIVERED: { label: "Entregada", color: "#2e7820", bg: "#dcfce7" },
  CANCELLED: { label: "Cancelada", color: "#b91c1c", bg: "#fee2e2" },
  PAYMENT_REJECTED: { label: "Pago rechazado", color: "#b91c1c", bg: "#fee2e2" },
  REFUND_IN_PROGRESS: { label: "Reembolso en proceso", color: "#9333ea", bg: "#f3e8ff" },
  REFUND_PROCESSED: { label: "Reembolsada", color: "#6b7280", bg: "#f3f4f6" },
};

interface Listing {
  id: string;
  name: string;
  price: number;
  stock: number;
  image: string | null;
}

const LOW_STOCK_THRESHOLD = 5;

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "";
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

export const SalesScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderApi[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sellerId = user ? Number(user.id) : null;

  const loadOrders = useCallback(async () => {
    if (!sellerId) return;
    setIsLoading(true);
    setError(null);
    try {
      const [ordersData, listingsData] = await Promise.all([
        getOrdersBySeller(sellerId),
        getSellerListings(sellerId, 0, 10)
      ]);
      // CA 1: ordenar por fecha descendente
      const sortedOrders = [...ordersData].sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });
      setOrders(sortedOrders);
      setListings(listingsData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudieron cargar las ventas"
      );
    } finally {
      setIsLoading(false);
    }
  }, [sellerId]);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders])
  );

  const recentOrders = orders.slice(0, 3);

  const getOrderTotal = (order: OrderApi) => {
    // Filter to this seller's items; fall back to all items if backend omits sellerId
    const filtered = order.items.filter(
      (item) => item.sellerId != null && Number(item.sellerId) === Number(sellerId)
    );
    const items = filtered.length > 0 ? filtered : order.items;
    return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mis ventas</Text>
          <TouchableOpacity style={styles.headerBell} onPress={() => router.push("/notifications")}>
            <Ionicons name="notifications-outline" size={22} color="#fef3c7" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Historial de ventas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Historial de ventas</Text>

          {isLoading ? (
            <View style={styles.loadingState}>
              <ActivityIndicator size="small" color="#c2410c" />
              <Text style={styles.loadingText}>Cargando ventas...</Text>
            </View>
          ) : error ? (
            <View style={styles.loadingState}>
              <Text style={styles.loadingText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={loadOrders}>
                <Text style={styles.retryText}>Reintentar</Text>
              </TouchableOpacity>
            </View>
          ) : recentOrders.length === 0 ? (
            <View style={styles.loadingState}>
              <Text style={styles.loadingText}>No tenés ventas aún</Text>
            </View>
          ) : (
            recentOrders.map((order, index) => {
              const conf = ORDER_STATUS_CONFIG[order.status];
              const total = getOrderTotal(order);
              return (
                <View key={order.id}>
                  <TouchableOpacity
                    style={styles.orderRow}
                    activeOpacity={0.7}
                    onPress={() => router.push(`/sale-detail/${order.id}`)}
                  >
                    <View style={styles.orderMain}>
                      <View style={styles.orderTopLine}>
                        <Text style={styles.orderNumber}>Orden #{order.id}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: conf.bg }]}>
                          <Text style={[styles.statusText, { color: conf.color }]}>
                            {conf.label}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.orderDate}>{formatDate(order.createdAt)}</Text>
                      <Text style={styles.orderTotal}>
                        ${total.toLocaleString("es-AR")}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#78716c" />
                  </TouchableOpacity>
                  {index < recentOrders.length - 1 && (
                    <View style={styles.divider} />
                  )}
                </View>
              );
            })
          )}

          {orders.length > 3 && (
            <TouchableOpacity
              style={styles.verTodo}
              onPress={() => router.push("/sales-history")}
            >
              <Text style={styles.verTodoText}>Ver todo</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Mis publicaciones */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mis publicaciones</Text>

          {listings.length === 0 ? (
            <View style={styles.loadingState}>
              <Text style={styles.loadingText}>No tenés publicaciones aún</Text>
            </View>
          ) : (
            listings.slice(0, 3).map((listing, index) => {
              const isLowStock = listing.stock <= LOW_STOCK_THRESHOLD;
              return (
                <View key={listing.id}>
                  <TouchableOpacity
                    style={styles.listingRow}
                    activeOpacity={0.7}
                    onPress={() => router.push(`/listing-detail/${listing.id}`)}
                  >
                    <View style={styles.listingImage}>
                      {listing.image ? (
                        <Image source={{ uri: listing.image }} style={{ width: "100%", height: "100%", borderRadius: 8 }} />
                      ) : (
                        <Ionicons name="image-outline" size={32} color="#d6d3d1" />
                      )}
                    </View>

                    <View style={styles.listingInfo}>
                      <Text style={styles.listingName} numberOfLines={1}>
                        {listing.name}
                      </Text>
                      <Text style={styles.listingPrice}>
                        ${listing.price.toLocaleString("es-AR")}
                      </Text>
                      <View style={styles.stockRow}>
                        {isLowStock && (
                          <Ionicons name="warning-outline" size={13} color="#d97706" />
                        )}
                        <Text
                          style={[
                            styles.stockText,
                            isLowStock && styles.stockTextLow,
                          ]}
                        >
                          Stock: {listing.stock}
                        </Text>
                      </View>
                    </View>

                    <Ionicons name="chevron-forward" size={16} color="#78716c" />
                  </TouchableOpacity>
                  {index < Math.min(listings.length, 3) - 1 && (
                    <View style={styles.divider} />
                  )}
                </View>
              );
            })
          )}

          {listings.length > 3 && (
            <TouchableOpacity
              style={styles.verTodo}
              onPress={() => router.push("/my-listings")}
            >
              <Text style={styles.verTodoText}>Ver todo</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Nueva publicación button */}
      <SafeAreaView edges={["bottom"]} style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.newListingButton}
          activeOpacity={0.8}
          onPress={() => router.push("/new-listing")}
        >
          <Text style={styles.newListingText}>Nueva publicación</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
  },
  topSafeArea: {
    backgroundColor: "#c2410c",
  },
  header: {
    backgroundColor: "#c2410c",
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
    fontSize: 16,
    fontWeight: "700",
  },
  headerBell: {
    position: "relative",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
    gap: 8,
  },
  section: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 4,
  },
  sectionTitle: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 14,
  },
  loadingState: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 8,
  },
  loadingText: {
    color: "#78716c",
    fontSize: 13,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#c2410c",
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    gap: 8,
  },
  orderMain: {
    flex: 1,
    gap: 2,
  },
  orderTopLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  orderNumber: {
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "500",
  },
  statusBadge: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
  },
  orderDate: {
    color: "#78716c",
    fontSize: 11,
    marginTop: 1,
  },
  orderTotal: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "#e7e5e4",
  },
  verTodo: {
    alignItems: "center",
    paddingVertical: 14,
  },
  verTodoText: {
    color: "#c2410c",
    fontSize: 13,
    fontWeight: "500",
  },
  listingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  listingImage: {
    width: 72,
    height: 72,
    backgroundColor: "#f5f5f4",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
  },
  listingInfo: {
    flex: 1,
    gap: 3,
  },
  listingName: {
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "400",
  },
  listingPrice: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "700",
  },
  stockRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  stockText: {
    color: "#2e7820",
    fontSize: 12,
    fontWeight: "500",
  },
  stockTextLow: {
    color: "#d97706",
  },
  bottomBar: {
    backgroundColor: "#fef3c7",
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#e7e5e4",
  },
  newListingButton: {
    backgroundColor: "#c2410c",
    borderRadius: 8,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  newListingText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});

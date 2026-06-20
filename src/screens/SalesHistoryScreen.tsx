import { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { getOrdersBySeller } from "@services/orders";
import { getErrorMessage , formatPrice} from "@utils/index";
import type { OrderApi, OrderApiStatus } from "@/types";
import { NotificationBell } from "@components/index";
import { AppColors, getStatusColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";

const makeStatusConfig = (
  COLORS: AppColors
): Record<OrderApiStatus, { label: string; color: string; bg: string }> => {
  const s = getStatusColors(COLORS);
  return {
    PENDING_PAYMENT: { label: "Pendiente", color: s.warning.fg, bg: s.warning.bg },
    CONFIRMED: { label: "Confirmada", color: s.success.fg, bg: s.success.bg },
    IN_PREPARATION: { label: "En preparación", color: s.primary.fg, bg: s.primary.bg },
    SHIPPED: { label: "Enviada", color: s.info.fg, bg: s.info.bg },
    DELIVERED: { label: "Entregada", color: s.success.fg, bg: s.success.bg },
    CANCELLED: { label: "Cancelada", color: s.error.fg, bg: s.error.bg },
    PAYMENT_REJECTED: { label: "Pago rechazado", color: s.error.fg, bg: s.error.bg },
    REFUND_IN_PROGRESS: { label: "Reembolso en proceso", color: s.neutral.fg, bg: s.neutral.bg },
    REFUND_PROCESSED: { label: "Reembolsada", color: s.neutral.fg, bg: s.neutral.bg },
  };
};

type StatusFilter = OrderApiStatus | null;

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: null, label: "Todas" },
  { key: "PENDING_PAYMENT", label: "Pendientes" },
  { key: "CONFIRMED", label: "Confirmadas" },
  { key: "IN_PREPARATION", label: "En preparación" },
  { key: "SHIPPED", label: "Enviadas" },
  { key: "DELIVERED", label: "Entregadas" },
  { key: "CANCELLED", label: "Canceladas" },
  { key: "PAYMENT_REJECTED", label: "Pago rechazado" },
  { key: "REFUND_IN_PROGRESS", label: "Reembolsando" },
  { key: "REFUND_PROCESSED", label: "Reembolsadas" },
];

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

export const SalesHistoryScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const ORDER_STATUS_CONFIG = makeStatusConfig(COLORS);
  const router = useRouter();
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderApi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<StatusFilter>(null);

  const sellerId = user ? Number(user.id) : null;

  const loadOrders = useCallback(async () => {
    if (!sellerId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getOrdersBySeller(sellerId);
      // CA 1: ordenar por fecha descendente (más reciente primero)
      const sorted = [...data].sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });
      setOrders(sorted);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudieron cargar las ventas. Intentá de nuevo."));
    } finally {
      setIsLoading(false);
    }
  }, [sellerId]);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders])
  );

  const filteredOrders = orders.filter((o) =>
    selectedFilter ? o.status === selectedFilter : true
  );

  const getOrderTotal = (order: OrderApi) => {
    // Filter to this seller's items; fall back to all items if backend omits sellerId
    const filtered = order.items.filter(
      (item) => item.sellerId != null && Number(item.sellerId) === Number(sellerId)
    );
    const items = filtered.length > 0 ? filtered : order.items;
    return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  };

  const renderOrder = ({ item }: { item: OrderApi }) => {
    const conf = ORDER_STATUS_CONFIG[item.status];
    const total = getOrderTotal(item);
    return (
      <TouchableOpacity
        style={styles.orderCard}
        activeOpacity={0.7}
        onPress={() => router.push(`/sale-detail/${item.id}`)}
      >
        <View style={styles.orderTopRow}>
          <Text style={styles.orderNumber}>Orden #{item.id}</Text>
          <View style={[styles.statusBadge, { backgroundColor: conf.bg }]}>
            <Text style={[styles.statusText, { color: conf.color }]}>
              {conf.label}
            </Text>
          </View>
        </View>

        <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>

        <View style={styles.orderBottomRow}>
          <Text style={styles.orderTotal}>{formatPrice(total)}</Text>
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
          <Text style={styles.headerTitle}>Historial de ventas</Text>
          <NotificationBell color="#fef3c7" />
        </View>
      </SafeAreaView>

      <View style={styles.content}>
        {/* Filters */}
        <View style={styles.filtersContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersRow}
          >
            {FILTERS.map((f) => (
              <TouchableOpacity
                key={f.key ?? "all"}
                style={[
                  styles.filterChip,
                  selectedFilter === f.key && styles.filterChipActive,
                ]}
                onPress={() => setSelectedFilter(f.key)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selectedFilter === f.key && styles.filterChipTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Orders list */}
        {isLoading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator size="small" color={COLORS.primary} />
            <Text style={styles.emptyText}>Cargando ventas...</Text>
          </View>
        ) : error ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadOrders}>
              <Text style={styles.retryText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filteredOrders}
            renderItem={renderOrder}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="receipt-outline" size={48} color={COLORS.gray[400]} />
                <Text style={styles.emptyText}>
                  {selectedFilter
                    ? `No tenés ventas con el estado "${
                        FILTERS.find((f) => f.key === selectedFilter)?.label ?? ""
                      }"`
                    : "Aún no tenés ventas registradas"}
                </Text>
              </View>
            }
          />
        )}
      </View>
    </View>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    fontSize: 16,
    fontWeight: "700",
  },
  headerBell: {
    position: "relative",
  },
  content: {
    flex: 1,
  },
  filtersContainer: {
    backgroundColor: COLORS.background,
    paddingTop: 10,
    paddingBottom: 8,
    paddingLeft: 10,
  },
  filtersRow: {
    flexGrow: 1,
    justifyContent: "center",
    gap: 8,
    paddingRight: 16,
  },
  filterChip: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: COLORS.outline,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 20,
    paddingTop: 10,
    gap: 8,
  },
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.outline,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  orderTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  orderNumber: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: "600",
    flex: 1,
  },
  statusBadge: {
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
  },
  orderDate: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 3,
  },
  orderBottomRow: {
    marginTop: 4,
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
  },
  orderTotal: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 24,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  retryText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
});

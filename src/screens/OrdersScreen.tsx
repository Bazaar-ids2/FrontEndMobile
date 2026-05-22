import { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { useAppAlert } from "@context/AppAlertContext";
import { getOrdersByBuyer, updateOrderStatus } from "@services/orders";
import { getErrorMessage } from "@utils/index";
import type { OrderApi, OrderApiStatus } from "@/types";

const STATUS_CONFIG: Record<
  OrderApiStatus,
  { label: string; color: string; bg: string }
> = {
  PENDING_PAYMENT: { label: "Pendiente", color: "#d97706", bg: "#fef3c7" },
  CONFIRMED: { label: "Confirmada", color: "#2e7820", bg: "#d9f99d" },
  IN_PREPARATION: { label: "En preparación", color: "#c2410c", bg: "#fff7ed" },
  SHIPPED: { label: "Enviada", color: "#2563eb", bg: "#dbeafe" },
  DELIVERED: { label: "Entregada", color: "#2e7820", bg: "#dcfce7" },
  CANCELLED: { label: "Cancelada", color: "#b91c1c", bg: "#fee2e2" },
  PAYMENT_REJECTED: {
    label: "Pago rechazado",
    color: "#b91c1c",
    bg: "#fee2e2",
  },
  REFUND_IN_PROGRESS: {
    label: "Reembolso en proceso",
    color: "#9333ea",
    bg: "#f3e8ff",
  },
  REFUND_PROCESSED: { label: "Reembolsada", color: "#6b7280", bg: "#f3f4f6" },
};

type StatusFilter = OrderApiStatus | null;

const FILTERS: { key: StatusFilter | null; label: string }[] = [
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

export const OrdersScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderApi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<StatusFilter>(null);
  const [showReceivedModal, setShowReceivedModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const { showAlert } = useAppAlert();

  const userId = user ? Number(String(user.id).trim()) : null;

  const loadOrders = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getOrdersByBuyer(userId);
      // CA 1: ordenar por fecha descendente (más reciente primero)
      const sorted = [...data].sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });
      setOrders(sorted);
    } catch (err) {
      setError(
        getErrorMessage(err, "No se pudieron cargar las órdenes. Intentá de nuevo.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders]),
  );

  // CA 3: filtrado local por estado (todos los datos ya cargados)
  const filteredOrders = orders.filter((o) =>
    selectedFilter ? o.status === selectedFilter : true,
  );

  const handleConfirmDelivery = async () => {
    if (!selectedOrderId || !userId) return;
    setIsUpdating(true);
    try {
      await updateOrderStatus(selectedOrderId, {
        status: "DELIVERED",
        userId,
      });
      setShowReceivedModal(false);
      setSelectedOrderId(null);
      await loadOrders();
    } catch (err) {
      showAlert({
        type: "error",
        title: "No se pudo confirmar",
        message: getErrorMessage(err, "No se pudo confirmar la entrega. Por favor, intentá de nuevo."),
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const getOrderTotal = (order: OrderApi) => {
    const subtotal = order.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    const discount = order.discountPercentage
      ? (subtotal * order.discountPercentage) / 100
      : 0;
    return subtotal - discount;
  };

  const getOrderFirstProduct = (order: OrderApi) =>
    order.items[0]?.productName ?? "Orden";

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerSideAction}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Mis órdenes</Text>

          <TouchableOpacity
            style={styles.headerSideAction}
            onPress={() => router.push("/notifications")}
          >
            <Ionicons name="notifications-outline" size={22} color="#fef3c7" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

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
          <ActivityIndicator size="small" color="#c2410c" />
          <Text style={styles.emptyText}>Cargando órdenes...</Text>
        </View>
      ) : error ? (
        <View style={styles.emptyState}>
          <Ionicons name="alert-circle-outline" size={48} color="#d6d3d1" />
          <Text style={styles.emptyText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadOrders}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="bag-outline" size={48} color="#d6d3d1" />
              <Text style={styles.emptyText}>
                {selectedFilter
                  ? `No tenés órdenes con el estado "${
                      FILTERS.find((f) => f.key === selectedFilter)?.label ?? ""
                    }"`
                  : "Aún no has realizado ninguna compra"}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const statusConf = STATUS_CONFIG[item.status];
            const total = getOrderTotal(item);
            const productName = getOrderFirstProduct(item);
            const itemCount = item.items.length;
            return (
              <TouchableOpacity
                style={styles.orderCard}
                activeOpacity={0.7}
                onPress={() => router.push(`/order-detail/${item.id}`)}
              >
                <View style={styles.orderInfo}>
                  <View style={styles.orderTopRow}>
                    <Text style={styles.orderName} numberOfLines={1}>
                      {productName}
                      {itemCount > 1 ? ` y ${itemCount - 1} más` : ""}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: statusConf.bg },
                      ]}
                    >
                      <Text
                        style={[styles.statusText, { color: statusConf.color }]}
                      >
                        {statusConf.label}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.orderDate}>
                    {formatDate(item.createdAt)}
                  </Text>

                  <View style={styles.orderBottomRow}>
                    <Text style={styles.orderPrice}>
                      ${total.toLocaleString("es-AR")}
                    </Text>

                    {item.status === "PENDING_PAYMENT" && (
                      <TouchableOpacity
                        style={styles.actionButton}
                        activeOpacity={0.8}
                        onPress={() => router.push(`/order-detail/${item.id}`)}
                      >
                        <Text style={styles.actionButtonText}>Pagar</Text>
                      </TouchableOpacity>
                    )}
                    {item.status === "SHIPPED" && (
                      <TouchableOpacity
                        style={styles.actionButton}
                        activeOpacity={0.8}
                        onPress={() => {
                          setSelectedOrderId(item.id);
                          setShowReceivedModal(true);
                        }}
                      >
                        <Text style={styles.actionButtonText}>
                          Ya lo recibí
                        </Text>
                      </TouchableOpacity>
                    )}
                    {item.status !== "PENDING_PAYMENT" &&
                      item.status !== "SHIPPED" && (
                        <View style={styles.actionButtonPlaceholder} />
                      )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <Modal
        visible={showReceivedModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReceivedModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>¿Recibiste tu pedido?</Text>
            <Text style={styles.modalSubtitle}>
              Confirmá el recibo sólo si tenés el producto en tus manos
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondaryButton}
                activeOpacity={0.8}
                onPress={() => setShowReceivedModal(false)}
                disabled={isUpdating}
              >
                <Text style={styles.modalSecondaryButtonText}>Todavía no</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryButton}
                activeOpacity={0.8}
                onPress={handleConfirmDelivery}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalPrimaryButtonText}>
                    Sí, lo recibí
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  },
  headerSideAction: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
    flex: 1,
    textAlign: "center",
  },
  filtersContainer: {
    backgroundColor: "#fef3c7",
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
    backgroundColor: "#ffffff",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "#e7e5e4",
  },
  filterChipActive: {
    backgroundColor: "#c2410c",
    borderColor: "#c2410c",
  },
  filterChipText: {
    color: "#868686",
    fontSize: 11,
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  listContent: {
    padding: 14,
    paddingBottom: 20,
    gap: 10,
  },
  orderCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    padding: 12,
  },
  orderInfo: {
    flex: 1,
    justifyContent: "flex-start",
  },
  orderTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  orderName: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  statusBadge: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "600",
  },
  actionButton: {
    backgroundColor: "#c2410c",
    borderRadius: 6,
    height: 36,
    width: 128,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonPlaceholder: {
    height: 36,
    width: 128,
  },
  actionButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  orderBottomRow: {
    marginTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 36,
    gap: 12,
  },
  orderPrice: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "700",
  },
  orderDate: {
    color: "#78716c",
    fontSize: 11,
    fontWeight: "400",
    marginTop: 2,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyText: {
    color: "#78716c",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 24,
  },
  retryButton: {
    backgroundColor: "#c2410c",
    borderRadius: 6,
    paddingHorizontal: 24,
    paddingVertical: 10,
    marginTop: 4,
  },
  retryButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  modalCard: {
    backgroundColor: "#f5ebc1",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e6d6a8",
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  modalTitle: {
    color: "#1c1917",
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 28,
  },
  modalSubtitle: {
    color: "#57534e",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  modalSecondaryButton: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#c2410c",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5ebc1",
  },
  modalSecondaryButtonText: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "500",
  },
  modalPrimaryButton: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: "#c2410c",
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
});

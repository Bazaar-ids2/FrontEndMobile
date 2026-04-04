import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ScrollView,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "payment_rejected"
  | "refund_in_progress"
  | "refunded";
type OrderStatusFilter = OrderStatus;

interface Order {
  id: string;
  productName: string;
  price: number;
  quantity: number;
  status: OrderStatus;
  date: string;
  seller: string;
  image: string | null;
}

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; color: string; bg: string }
> = {
  pending: { label: "Pendiente", color: "#d97706", bg: "#fef3c7" },
  confirmed: { label: "Confirmada", color: "#2e7820", bg: "#d9f99d" },
  shipped: { label: "Enviada", color: "#2563eb", bg: "#dbeafe" },
  delivered: { label: "Entregada", color: "#2e7820", bg: "#dcfce7" },
  cancelled: { label: "Cancelada", color: "#b91c1c", bg: "#fee2e2" },
  payment_rejected: { label: "Pago rechazado", color: "#b91c1c", bg: "#fee2e2" },
  refund_in_progress: { label: "Reembolso en proceso", color: "#9333ea", bg: "#f3e8ff" },
  refunded: { label: "Reembolsada", color: "#6b7280", bg: "#f3f4f6" },
};

const FILTERS: { key: OrderStatusFilter; label: string }[] = [
  { key: "pending", label: "Pendientes" },
  { key: "confirmed", label: "Confirmadas" },
  { key: "shipped", label: "Enviadas" },
  { key: "delivered", label: "Entregadas" },
  { key: "cancelled", label: "Canceladas" },
  { key: "payment_rejected", label: "Pago rechazado" },
  { key: "refund_in_progress", label: "Reembolsando" },
  { key: "refunded", label: "Reembolsadas" },
];

// TODO: reemplazar con datos de la API
const MOCK_ORDERS: Order[] = [
  {
    id: "1001",
    productName: "Auriculares Bluetooth",
    price: 15000,
    quantity: 1,
    status: "confirmed",
    date: "Ayer",
    seller: "TechStore",
    image: null,
  },
  {
    id: "1002",
    productName: "Zapatillas Running",
    price: 45000,
    quantity: 1,
    status: "shipped",
    date: "03 Abr 2026",
    seller: "SportMax",
    image: null,
  },
  {
    id: "1003",
    productName: "Teclado Mecánico",
    price: 35000,
    quantity: 1,
    status: "pending",
    date: "01 Abr 2026",
    seller: "TechStore",
    image: null,
  },
  {
    id: "1004",
    productName: "Remera Oversize",
    price: 8500,
    quantity: 2,
    status: "cancelled",
    date: "30 Mar 2026",
    seller: "ModaBA",
    image: null,
  },
  {
    id: "1005",
    productName: "Lámpara LED",
    price: 12000,
    quantity: 1,
    status: "delivered",
    date: "29 Mar 2026",
    seller: "DecoHome",
    image: null,
  },
  {
    id: "1006",
    productName: "Set de Ollas",
    price: 28000,
    quantity: 1,
    status: "payment_rejected",
    date: "27 Mar 2026",
    seller: "CocinaPlus",
    image: null,
  },
  {
    id: "1007",
    productName: "Silla Gamer",
    price: 48000,
    quantity: 1,
    status: "refund_in_progress",
    date: "25 Mar 2026",
    seller: "TechStore",
    image: null,
  },
  {
    id: "1008",
    productName: "Gafas de Sol",
    price: 9000,
    quantity: 1,
    status: "refunded",
    date: "22 Mar 2026",
    seller: "ModaBA",
    image: null,
  }
];

export const OrdersScreen = () => {
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState<OrderStatusFilter | null>(
    null
  );
  const [showReceivedModal, setShowReceivedModal] = useState(false);

  const filteredOrders = MOCK_ORDERS.filter((o) =>
    selectedFilter ? o.status === selectedFilter : true
  );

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

          <TouchableOpacity style={styles.headerSideAction} onPress={() => router.push("/notifications")}>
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
              key={f.key}
              style={[
                styles.filterChip,
                selectedFilter === f.key && styles.filterChipActive,
              ]}
              onPress={() =>
                setSelectedFilter((prev) => (prev === f.key ? null : f.key))
              }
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
      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="bag-outline" size={48} color="#d6d3d1" />
            <Text style={styles.emptyText}>No tenés compras</Text>
          </View>
        }
        renderItem={({ item }) => {
          const statusConf = STATUS_CONFIG[item.status];
          return (
            <TouchableOpacity
              style={styles.orderCard}
              activeOpacity={0.7}
              onPress={() => router.push(`/order-detail/${item.id}`)}
            >
              {/* Info */}
              <View style={styles.orderInfo}>
                <View style={styles.orderTopRow}>
                  <Text style={styles.orderName} numberOfLines={1}>
                    {item.productName}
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

                <Text style={styles.orderDate}>{item.date}</Text>

                <View style={styles.orderBottomRow}>
                  <Text style={styles.orderPrice}>
                    ${item.price.toLocaleString("es-AR")}
                    {item.quantity > 1 && (
                      <Text style={styles.orderQty}> x{item.quantity}</Text>
                    )}
                  </Text>

                  {item.status === "pending" && (
                    <TouchableOpacity
                      style={styles.actionButton}
                      activeOpacity={0.8}
                      onPress={() => router.push("/checkout")}
                    >
                      <Text style={styles.actionButtonText}>Pagar</Text>
                    </TouchableOpacity>
                  )}
                  {item.status === "shipped" && (
                    <TouchableOpacity
                      style={styles.actionButton}
                      activeOpacity={0.8}
                      onPress={() => setShowReceivedModal(true)}
                    >
                      <Text style={styles.actionButtonText}>Ya lo recibí</Text>
                    </TouchableOpacity>
                  )}
                  {item.status !== "pending" && item.status !== "shipped" && (
                    <View style={styles.actionButtonPlaceholder} />
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />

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
              >
                <Text style={styles.modalSecondaryButtonText}>Todavía no</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryButton}
                activeOpacity={0.8}
                onPress={() => setShowReceivedModal(false)}
              >
                <Text style={styles.modalPrimaryButtonText}>Sí, lo recibí</Text>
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
  orderQty: {
    color: "#78716c",
    fontSize: 12,
    fontWeight: "400",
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

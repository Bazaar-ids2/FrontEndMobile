import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ScrollView,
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

interface SaleOrder {
  id: string;
  orderNumber: string;
  date: string;
  status: OrderStatus;
  total: number;
}

const ORDER_STATUS_CONFIG: Record<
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

type OrderStatusFilter = OrderStatus;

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
const MOCK_ORDERS: SaleOrder[] = [
  { id: "1", orderNumber: "FGA-2547", date: "Ayer", status: "confirmed", total: 151412 },
  { id: "2", orderNumber: "HTQ-7216", date: "Ayer", status: "pending", total: 623156 },
  { id: "3", orderNumber: "JOA-8219", date: "30/03/2026", status: "shipped", total: 59847 },
  { id: "4", orderNumber: "CAV-2484", date: "30/03/2026", status: "delivered", total: 113953 },
  { id: "5", orderNumber: "CPA-7864", date: "30/03/2026", status: "delivered", total: 231582 },
];

export const SalesHistoryScreen = () => {
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState<OrderStatusFilter | null>(
    null
  );

  const filteredOrders = MOCK_ORDERS.filter((o) =>
    selectedFilter ? o.status === selectedFilter : true
  );

  const renderOrder = ({ item }: { item: SaleOrder }) => {
    const conf = ORDER_STATUS_CONFIG[item.status];
    return (
      <TouchableOpacity
        style={styles.orderCard}
        activeOpacity={0.7}
        onPress={() => router.push(`/sale-detail/${item.id}`)}
      >
        <View style={styles.orderTopRow}>
          <Text style={styles.orderNumber}>Orden #{item.orderNumber}</Text>
          <View style={[styles.statusBadge, { backgroundColor: conf.bg }]}> 
            <Text style={[styles.statusText, { color: conf.color }]}> 
              {conf.label}
            </Text>
          </View>
        </View>

        <Text style={styles.orderDate}>{item.date}</Text>

        <View style={styles.orderBottomRow}>
          <Text style={styles.orderTotal}>${item.total.toLocaleString("es-AR")}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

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
          <TouchableOpacity style={styles.headerBell} onPress={() => router.push("/notifications")}>
            <Ionicons
              name="notifications-outline"
              size={22}
              color="#fef3c7"
            />
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>3</Text>
            </View>
          </TouchableOpacity>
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
          renderItem={renderOrder}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={48} color="#d6d3d1" />
              <Text style={styles.emptyText}>No hay órdenes con ese estado</Text>
            </View>
          }
        />
      </View>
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
  bellBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#F59E0B",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "700",
  },
  content: {
    flex: 1,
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
  sectionTitle: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 8,
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 20,
    paddingTop: 10,
    gap: 8,
  },
  orderCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e7e5e4",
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
    color: "#1c1917",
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
    color: "#78716c",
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
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "700",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: {
    color: "#78716c",
    fontSize: 14,
  },
});

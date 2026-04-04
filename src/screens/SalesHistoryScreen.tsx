import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

type OrderStatus =
  | "confirmed"
  | "preparing"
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
  confirmed: { label: "Confirmada", color: "#2e7820", bg: "#dcfce7" },
  preparing: { label: "En preparación", color: "#92400e", bg: "#fef3c7" },
  shipped: { label: "Enviada", color: "#d97706", bg: "#fff7ed" },
  delivered: { label: "Entregada", color: "#2e7820", bg: "#dcfce7" },
  cancelled: { label: "Cancelada", color: "#b91c1c", bg: "#fee2e2" },
  payment_rejected: { label: "Pago rechazado", color: "#b91c1c", bg: "#fee2e2" },
  refund_in_progress: { label: "Reembolso en proceso", color: "#9333ea", bg: "#f3e8ff" },
  refunded: { label: "Reembolsado", color: "#6b7280", bg: "#f3f4f6" },
};

type FilterOption = "all" | OrderStatus;

const FILTER_OPTIONS: { value: FilterOption; label: string }[] = [
  { value: "all", label: "Filtrar estado" },
  { value: "confirmed", label: "Confirmada" },
  { value: "preparing", label: "En preparación" },
  { value: "shipped", label: "Enviada" },
  { value: "delivered", label: "Entregada" },
  { value: "cancelled", label: "Cancelada" },
  { value: "payment_rejected", label: "Pago rechazado" },
  { value: "refund_in_progress", label: "Reembolso en proceso" },
  { value: "refunded", label: "Reembolsado" },
];

// TODO: reemplazar con datos de la API
const MOCK_ORDERS: SaleOrder[] = [
  { id: "1", orderNumber: "FGA-2547", date: "Ayer", status: "confirmed", total: 151412 },
  { id: "2", orderNumber: "HTQ-7216", date: "Ayer", status: "preparing", total: 623156 },
  { id: "3", orderNumber: "JOA-8219", date: "30/03/2026", status: "shipped", total: 59847 },
  { id: "4", orderNumber: "CAV-2484", date: "30/03/2026", status: "delivered", total: 113953 },
  { id: "5", orderNumber: "CPA-7864", date: "30/03/2026", status: "delivered", total: 231582 },
];

export const SalesHistoryScreen = () => {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterOption>("all");
  const [showDropdown, setShowDropdown] = useState(false);

  const filteredOrders =
    filter === "all"
      ? MOCK_ORDERS
      : MOCK_ORDERS.filter((o) => o.status === filter);

  const currentFilterLabel =
    FILTER_OPTIONS.find((f) => f.value === filter)?.label ?? "Filtrar estado";

  const renderOrder = ({ item, index }: { item: SaleOrder; index: number }) => {
    const conf = ORDER_STATUS_CONFIG[item.status];
    return (
      <View>
        <TouchableOpacity
          style={styles.orderRow}
          activeOpacity={0.7}
          onPress={() => router.push(`/sale-detail/${item.id}`)}
        >
          <View style={styles.orderMain}>
            <View style={styles.orderTopLine}>
              <Text style={styles.orderNumber}>Orden #{item.orderNumber}</Text>
              <View style={[styles.statusBadge, { backgroundColor: conf.bg }]}>
                <Text style={[styles.statusText, { color: conf.color }]}>
                  {conf.label}
                </Text>
              </View>
            </View>
            <Text style={styles.orderDate}>{item.date}</Text>
            <Text style={styles.orderTotal}>
              ${item.total.toLocaleString("es-AR")}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color="#78716c" />
        </TouchableOpacity>
        {index < filteredOrders.length - 1 && <View style={styles.divider} />}
      </View>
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
        {/* Filter dropdown */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={styles.filterButton}
            activeOpacity={0.7}
            onPress={() => setShowDropdown(!showDropdown)}
          >
            <Text
              style={[
                styles.filterText,
                filter !== "all" && styles.filterTextActive,
              ]}
            >
              {currentFilterLabel}
            </Text>
            <Ionicons
              name={showDropdown ? "chevron-up" : "chevron-down"}
              size={16}
              color="#78716c"
            />
          </TouchableOpacity>

          {showDropdown && (
            <View style={styles.dropdown}>
              {FILTER_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.dropdownItem,
                    filter === option.value && styles.dropdownItemActive,
                  ]}
                  onPress={() => {
                    setFilter(option.value);
                    setShowDropdown(false);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      filter === option.value && styles.dropdownTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Section title */}
        <Text style={styles.sectionTitle}>Historial de ventas</Text>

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
    backgroundColor: "#ffffff",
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
    paddingHorizontal: 14,
  },
  filterContainer: {
    marginTop: 16,
    marginBottom: 16,
    zIndex: 10,
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#d6d3d1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#ffffff",
  },
  filterText: {
    color: "#78716c",
    fontSize: 13,
    fontWeight: "400",
  },
  filterTextActive: {
    color: "#1c1917",
    fontWeight: "500",
  },
  dropdown: {
    position: "absolute",
    top: 44,
    left: 0,
    right: 0,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d6d3d1",
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dropdownItemActive: {
    backgroundColor: "#fef3c7",
  },
  dropdownText: {
    color: "#1c1917",
    fontSize: 13,
  },
  dropdownTextActive: {
    color: "#c2410c",
    fontWeight: "500",
  },
  sectionTitle: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 8,
  },
  listContent: {
    paddingBottom: 20,
  },
  orderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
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

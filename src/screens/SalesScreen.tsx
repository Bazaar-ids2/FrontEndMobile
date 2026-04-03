import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ScrollView,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

type SaleStatus = "all" | "pending" | "shipped" | "delivered" | "cancelled";

interface Sale {
  id: string;
  productName: string;
  price: number;
  quantity: number;
  status: SaleStatus;
  date: string;
  buyer: string;
  image: string | null;
}

const STATUS_CONFIG: Record<
  Exclude<SaleStatus, "all">,
  { label: string; color: string; bg: string }
> = {
  pending: { label: "Pendiente", color: "#d97706", bg: "#fef3c7" },
  shipped: { label: "Enviado", color: "#2563eb", bg: "#dbeafe" },
  delivered: { label: "Entregado", color: "#2e7820", bg: "#dcfce7" },
  cancelled: { label: "Cancelado", color: "#b91c1c", bg: "#fee2e2" },
};

const FILTERS: { key: SaleStatus; label: string }[] = [
  { key: "all", label: "Todas" },
  { key: "pending", label: "Pendientes" },
  { key: "shipped", label: "Enviadas" },
  { key: "delivered", label: "Entregadas" },
  { key: "cancelled", label: "Canceladas" },
];

// TODO: reemplazar con datos de la API
const MOCK_SALES: Sale[] = [
  {
    id: "2001",
    productName: "Auriculares Bluetooth",
    price: 15000,
    quantity: 1,
    status: "delivered",
    date: "28 Mar 2026",
    buyer: "Juan García",
    image: null,
  },
  {
    id: "2002",
    productName: "Teclado Mecánico",
    price: 35000,
    quantity: 1,
    status: "shipped",
    date: "30 Mar 2026",
    buyer: "María López",
    image: null,
  },
  {
    id: "2003",
    productName: "Freidora de aire",
    price: 100000,
    quantity: 1,
    status: "pending",
    date: "01 Abr 2026",
    buyer: "Carlos Rodríguez",
    image: null,
  },
];

export const SalesScreen = () => {
  const [selectedFilter, setSelectedFilter] = useState<SaleStatus>("all");

  const filteredSales = MOCK_SALES.filter(
    (s) => selectedFilter === "all" || s.status === selectedFilter
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mis ventas</Text>
          <TouchableOpacity>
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

      {/* Sales list */}
      <FlatList
        data={filteredSales}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="briefcase-outline" size={48} color="#d6d3d1" />
            <Text style={styles.emptyText}>No tenés ventas</Text>
          </View>
        }
        renderItem={({ item }) => {
          const statusConf = STATUS_CONFIG[item.status as Exclude<SaleStatus, "all">];
          return (
            <View style={styles.saleCard}>
              {/* Image */}
              <View style={styles.saleImage}>
                <Ionicons name="image-outline" size={28} color="#d6d3d1" />
              </View>

              {/* Info */}
              <View style={styles.saleInfo}>
                <View style={styles.saleTopRow}>
                  <Text style={styles.saleName} numberOfLines={1}>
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

                <Text style={styles.salePrice}>
                  ${item.price.toLocaleString("es-AR")}
                  {item.quantity > 1 && (
                    <Text style={styles.saleQty}> x{item.quantity}</Text>
                  )}
                </Text>

                <View style={styles.saleBottomRow}>
                  <Text style={styles.saleBuyer}>Comprador: {item.buyer}</Text>
                  <Text style={styles.saleDate}>{item.date}</Text>
                </View>
              </View>
            </View>
          );
        }}
      />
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
  headerTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  filtersContainer: {
    backgroundColor: "#fef3c7",
    paddingTop: 10,
    paddingBottom: 8,
    paddingLeft: 10,
  },
  filtersRow: {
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
  saleCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    flexDirection: "row",
    padding: 12,
    gap: 12,
  },
  saleImage: {
    width: 64,
    height: 64,
    backgroundColor: "#f5f5f4",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  saleInfo: {
    flex: 1,
    justifyContent: "space-between",
  },
  saleTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  saleName: {
    color: "#1c1917",
    fontSize: 13,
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
  salePrice: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 2,
  },
  saleQty: {
    color: "#78716c",
    fontSize: 12,
    fontWeight: "400",
  },
  saleBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  saleBuyer: {
    color: "#78716c",
    fontSize: 11,
    fontWeight: "400",
  },
  saleDate: {
    color: "#78716c",
    fontSize: 11,
    fontWeight: "400",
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
});

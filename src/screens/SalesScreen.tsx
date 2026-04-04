import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

type OrderStatus = "confirmed" | "shipped" | "delivered" | "cancelled";

interface SaleOrder {
  id: string;
  orderNumber: string;
  date: string;
  status: OrderStatus;
  total: number;
}

interface Listing {
  id: string;
  name: string;
  price: number;
  stock: number;
  image: string | null;
}

const ORDER_STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; color: string; bg: string }
> = {
  confirmed: { label: "Confirmada", color: "#2e7820", bg: "#dcfce7" },
  shipped: { label: "Enviada", color: "#d97706", bg: "#fef3c7" },
  delivered: { label: "Entregada", color: "#2e7820", bg: "#dcfce7" },
  cancelled: { label: "Cancelada", color: "#b91c1c", bg: "#fee2e2" },
};

// TODO: reemplazar con datos de la API
const MOCK_RECENT_ORDERS: SaleOrder[] = [
  { id: "1", orderNumber: "FGA-2547", date: "Ayer", status: "confirmed", total: 151412 },
  { id: "2", orderNumber: "HTQ-7216", date: "Ayer", status: "shipped", total: 623156 },
  { id: "3", orderNumber: "JOA-8219", date: "Ayer", status: "delivered", total: 59847 },
];

const MOCK_LISTINGS: Listing[] = [
  { id: "1", name: "AirPods Pro 3ra Gen", price: 260999, stock: 156, image: null },
  { id: "2", name: "Anteojos De Lectura B+d Smart...", price: 49900, stock: 3, image: null },
];

const LOW_STOCK_THRESHOLD = 5;

export const SalesScreen = () => {
  const router = useRouter();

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
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>3</Text>
            </View>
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

          {MOCK_RECENT_ORDERS.map((order, index) => {
            const conf = ORDER_STATUS_CONFIG[order.status];
            return (
              <View key={order.id}>
                <TouchableOpacity
                  style={styles.orderRow}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/sale-detail/${order.id}`)}
                >
                  <View style={styles.orderMain}>
                    <View style={styles.orderTopLine}>
                      <Text style={styles.orderNumber}>Orden #{order.orderNumber}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: conf.bg }]}>
                        <Text style={[styles.statusText, { color: conf.color }]}>
                          {conf.label}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.orderDate}>{order.date}</Text>
                    <Text style={styles.orderTotal}>
                      ${order.total.toLocaleString("es-AR")}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#78716c" />
                </TouchableOpacity>
                {index < MOCK_RECENT_ORDERS.length - 1 && (
                  <View style={styles.divider} />
                )}
              </View>
            );
          })}

          <TouchableOpacity
            style={styles.verTodo}
            onPress={() => router.push("/sales-history")}
          >
            <Text style={styles.verTodoText}>Ver todo</Text>
          </TouchableOpacity>
        </View>

        {/* Mis publicaciones */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mis publicaciones</Text>

          {MOCK_LISTINGS.map((listing, index) => {
            const isLowStock = listing.stock <= LOW_STOCK_THRESHOLD;
            return (
              <View key={listing.id}>
                <TouchableOpacity
                  style={styles.listingRow}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/listing-detail/${listing.id}`)}
                >
                  <View style={styles.listingImage}>
                    <Ionicons name="image-outline" size={32} color="#d6d3d1" />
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
                {index < MOCK_LISTINGS.length - 1 && (
                  <View style={styles.divider} />
                )}
              </View>
            );
          })}

          <TouchableOpacity
            style={styles.verTodo}
            onPress={() => router.push("/my-listings")}
          >
            <Text style={styles.verTodoText}>Ver todo</Text>
          </TouchableOpacity>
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

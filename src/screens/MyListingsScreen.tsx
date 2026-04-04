import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

type ListingStatus = "active" | "no_stock" | "disabled";

interface Listing {
  id: string;
  name: string;
  price: number;
  stock: number;
  status: ListingStatus;
  image: string | null;
}

const LOW_STOCK_THRESHOLD = 5;

// TODO: reemplazar con datos de la API
const MOCK_LISTINGS: Listing[] = [
  { id: "1", name: "AirPods Pro 3ra Gen", price: 260999, stock: 156, status: "active", image: null },
  { id: "2", name: "Anteojos De Lectura B+d Smart...", price: 49900, stock: 3, status: "active", image: null },
  { id: "3", name: "Zapatillas Nike Sb Malor Te...", price: 169999, stock: 0, status: "no_stock", image: null },
  { id: "4", name: "Disco sólido Ssd M.2 1tb...", price: 169999, stock: 63, status: "disabled", image: null },
];

const TABS: { key: ListingStatus; label: (count: number) => string }[] = [
  { key: "active", label: (n) => `Activas (${n})` },
  { key: "no_stock", label: (n) => `Sin stock (${n})` },
  { key: "disabled", label: (n) => `Deshabilitadas (${n})` },
];

export const MyListingsScreen = () => {
  const router = useRouter();
  const [selectedTab, setSelectedTab] = useState<ListingStatus>("active");
  const [listings, setListings] = useState<Listing[]>(MOCK_LISTINGS);

  const handleToggleStatus = (item: Listing) => {
    const newStatus: ListingStatus =
      item.status === "disabled" ? "active" : "disabled";
    const actionLabel = newStatus === "disabled" ? "deshabilitar" : "habilitar";

    Alert.alert(
      `¿${newStatus === "disabled" ? "Deshabilitar" : "Habilitar"} publicación?`,
      `¿Estás seguro de que querés ${actionLabel} "${item.name}"?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar",
          onPress: () => {
            setListings((prev) =>
              prev.map((l) =>
                l.id === item.id ? { ...l, status: newStatus } : l
              )
            );
          },
        },
      ]
    );
  };

  const counts: Record<ListingStatus, number> = {
    active: listings.filter((l) => l.status === "active").length,
    no_stock: listings.filter((l) => l.status === "no_stock").length,
    disabled: listings.filter((l) => l.status === "disabled").length,
  };

  const filteredListings = listings.filter((l) => l.status === selectedTab);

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
          <Text style={styles.headerTitle}>Mis Publicaciones</Text>
          <TouchableOpacity style={styles.headerBell} onPress={() => router.push("/notifications")}>
            <Ionicons name="notifications-outline" size={22} color="#fef3c7" />
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>3</Text>
            </View>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const isActive = selectedTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tab, isActive && styles.tabActive]}
              onPress={() => setSelectedTab(tab.key)}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.label(counts[tab.key])}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Listings */}
      <FlatList
        data={filteredListings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="pricetag-outline" size={48} color="#d6d3d1" />
            <Text style={styles.emptyText}>No tenés publicaciones aquí</Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.divider} />}
        renderItem={({ item }) => {
          const isLowStock = item.stock > 0 && item.stock <= LOW_STOCK_THRESHOLD;
          const isNoStock = item.stock === 0;
          const isDisabled = item.status === "disabled";

          return (
            <TouchableOpacity
              style={styles.listingRow}
              activeOpacity={0.7}
              onPress={() => router.push(`/listing-detail/${item.id}`)}
            >
              {/* Image */}
              <View style={styles.listingImage}>
                <Ionicons
                  name="image-outline"
                  size={28}
                  color="#d6d3d1"
                />
              </View>

              {/* Info */}
              <View style={styles.listingInfo}>
                <Text
                  style={[
                    styles.listingName,
                    isDisabled && styles.listingNameDisabled,
                  ]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Text
                  style={[
                    styles.listingPrice,
                    isDisabled && styles.listingPriceDisabled,
                  ]}
                >
                  $ {item.price.toLocaleString("es-AR")}
                </Text>
                <Text
                  style={[
                    styles.stockText,
                    isNoStock && styles.stockTextOut,
                    isLowStock && styles.stockTextLow,
                    isDisabled && styles.stockTextDisabled,
                  ]}
                >
                  {isNoStock
                    ? "Sin stock"
                    : isLowStock
                      ? `\u26A0 Stock: ${item.stock}`
                      : `Stock: ${item.stock}`}
                </Text>
              </View>

              <View style={styles.listingActions}>
                {item.status !== "no_stock" && (
                  <TouchableOpacity
                    style={styles.toggleButton}
                    onPress={() => handleToggleStatus(item)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name={
                        item.status === "disabled"
                          ? "eye-outline"
                          : "eye-off-outline"
                      }
                      size={20}
                      color={item.status === "disabled" ? "#2e7820" : "#78716c"}
                    />
                  </TouchableOpacity>
                )}
                <Ionicons name="chevron-forward" size={16} color="#78716c" />
              </View>
            </TouchableOpacity>
          );
        }}
      />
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
    height: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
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
  // Tabs
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: "#c2410c",
  },
  tabText: {
    color: "#000000",
    fontSize: 11,
    fontWeight: "400",
  },
  tabTextActive: {
    color: "#c2410c",
    fontWeight: "600",
  },
  // List
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 20,
  },
  divider: {
    height: 1,
    backgroundColor: "#d9d9d9",
  },
  listingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  listingImage: {
    width: 72,
    height: 80,
    backgroundColor: "#f9f9f9",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
  },
  listingInfo: {
    flex: 1,
    gap: 4,
  },
  listingName: {
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "400",
  },
  listingNameDisabled: {
    color: "#a8a29e",
  },
  listingPrice: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "600",
  },
  listingPriceDisabled: {
    color: "#a8a29e",
  },
  stockText: {
    color: "#2e7820",
    fontSize: 12,
    fontWeight: "600",
  },
  stockTextOut: {
    color: "#b91c1c",
  },
  stockTextLow: {
    color: "#F59E0B",
  },
  stockTextDisabled: {
    color: "#2e7820",
  },
  listingActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleButton: {
    padding: 4,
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

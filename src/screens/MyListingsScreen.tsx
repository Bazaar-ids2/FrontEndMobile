import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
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
  const [showToggleModal, setShowToggleModal] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<{
    listingId: string;
    listingName: string;
    newStatus: ListingStatus;
  } | null>(null);

  const getDisplayStatus = (listing: Listing): ListingStatus => {
    if (listing.stock === 0) return "no_stock";
    return listing.status === "disabled" ? "disabled" : "active";
  };

  const handleToggleStatus = (item: Listing) => {
    const newStatus: ListingStatus =
      item.status === "disabled" ? "active" : "disabled";
    setPendingToggle({
      listingId: item.id,
      listingName: item.name,
      newStatus,
    });
    setShowToggleModal(true);
  };

  const closeToggleModal = () => {
    setShowToggleModal(false);
    setPendingToggle(null);
  };

  const confirmToggleStatus = () => {
    if (!pendingToggle) return;

    setListings((prev) =>
      prev.map((l) =>
        l.id === pendingToggle.listingId
          ? { ...l, status: pendingToggle.newStatus }
          : l
      )
    );

    closeToggleModal();
  };

  const counts: Record<ListingStatus, number> = {
    active: listings.filter((l) => getDisplayStatus(l) === "active").length,
    no_stock: listings.filter((l) => getDisplayStatus(l) === "no_stock").length,
    disabled: listings.filter((l) => getDisplayStatus(l) === "disabled").length,
  };

  const filteredListings = listings.filter((l) => getDisplayStatus(l) === selectedTab);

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
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.headerIcon} onPress={() => router.push("/vouchers")}>
              <Ionicons name="ticket-outline" size={22} color="#fef3c7" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerIcon} onPress={() => router.push("/notifications")}>
              <Ionicons name="notifications-outline" size={22} color="#fef3c7" />
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>3</Text>
              </View>
            </TouchableOpacity>
          </View>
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
            <Text style={styles.emptyText}>
              {selectedTab === "active"
                ? "No tenés publicaciones activas"
                : selectedTab === "no_stock"
                  ? "No tenés publicaciones sin stock"
                  : "No tenés publicaciones deshabilitadas"}
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.divider} />}
        renderItem={({ item }) => {
          const displayStatus = getDisplayStatus(item);
          const isLowStock = item.stock > 0 && item.stock <= LOW_STOCK_THRESHOLD;
          const isNoStock = item.stock === 0;
          const isDisabled = displayStatus === "disabled";
          const isEnabled = item.status !== "disabled";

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
                <TouchableOpacity
                  style={[
                    styles.toggleSwitch,
                    isEnabled && styles.toggleSwitchOn,
                  ]}
                  onPress={() => handleToggleStatus(item)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.toggleThumb,
                      isEnabled && styles.toggleThumbOn,
                    ]}
                  />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <Modal
        visible={showToggleModal}
        transparent
        animationType="fade"
        onRequestClose={closeToggleModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {pendingToggle?.newStatus === "disabled"
                ? "¿Deshabilitar publicación?"
                : "¿Habilitar publicación?"}
            </Text>
            <Text style={styles.modalSubtitle}>
              {pendingToggle
                ? `¿Estás seguro de que querés ${pendingToggle.newStatus === "disabled" ? "deshabilitar" : "habilitar"} "${pendingToggle.listingName}"?`
                : ""}
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondaryButton}
                activeOpacity={0.8}
                onPress={closeToggleModal}
              >
                <Text style={styles.modalSecondaryButtonText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryButton}
                activeOpacity={0.8}
                onPress={confirmToggleStatus}
              >
                <Text style={styles.modalPrimaryButtonText}>Confirmar</Text>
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
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerIcon: {
    position: "relative",
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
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
    height: 10,
  },
  listingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    gap: 12,
    backgroundColor: "#ffffff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e7e5e4",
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
  toggleSwitch: {
    width: 40,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#d6d3d1",
    paddingHorizontal: 3,
    justifyContent: "center",
  },
  toggleSwitchOn: {
    backgroundColor: "#c2410c",
  },
  toggleThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#a8a29e",
    alignSelf: "flex-start",
  },
  toggleThumbOn: {
    alignSelf: "flex-end",
    backgroundColor: "#fef3c7",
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

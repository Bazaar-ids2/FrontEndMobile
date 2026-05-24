import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { useAppAlert } from "@context/AppAlertContext";
import { getSellerListings, deleteProduct, toggleProductState } from "@services/products";
import { getErrorMessage } from "@utils/index";
import { ScreenLoader } from "@components/ScreenLoader";

type ListingStatus = "active" | "no_stock" | "disabled";

interface Listing {
  id: string;
  name: string;
  price: number;
  stock: number;
  status: string; // API raw state
  image: string | null;
}

const LOW_STOCK_THRESHOLD = 5;

const TABS: { key: ListingStatus; label: (count: number) => string }[] = [
  { key: "active", label: (n) => `Activas (${n})` },
  { key: "no_stock", label: (n) => `Sin stock (${n})` },
  { key: "disabled", label: (n) => `Deshabilitadas (${n})` },
];

export const MyListingsScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { showAlert } = useAppAlert();
  
  const [selectedTab, setSelectedTab] = useState<ListingStatus>("active");
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isToggling, setIsToggling] = useState<string | null>(null);

  const loadListings = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await getSellerListings(Number(user.id));
      const mappedData: Listing[] = data.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        stock: item.stock ?? 0,
        status: item.status ?? "ENABLE",
        image: item.image,
      }));
      setListings(mappedData);
    } catch (err) {
      console.error("Error loading listings:", err);
      setLoadError(getErrorMessage(err, "No se pudieron cargar tus publicaciones. Intentá de nuevo."));
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  const mapStatus = (status: string, stock: number): ListingStatus => {
    if (stock === 0 || status === "WHITOUT_STOCK") return "no_stock";
    if (status === "DISABLE") return "disabled";
    return "active";
  };

  const handleDeleteListing = (item: Listing) => {
    showAlert({
      type: "warning",
      title: "Eliminar publicación",
      message: `¿Estás seguro de que querés eliminar "${item.name}"? Esta acción no se puede deshacer.`,
      buttons: [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Eliminar", 
          style: "destructive", 
          onPress: async () => {
            setIsDeleting(item.id);
            try {
              await deleteProduct(item.id);
              setListings(prev => prev.filter(l => l.id !== item.id));
              showAlert({
                type: "success",
                title: "Publicación eliminada",
                message: "La publicación se eliminó correctamente.",
              });
            } catch (err) {
              showAlert({
                type: "error",
                title: "Error",
                message: "No se pudo eliminar la publicación",
              });
            } finally {
              setIsDeleting(null);
            }
          } 
        },
      ],
    });
  };

  const handleToggleState = (item: Listing) => {
    const currentStatus = mapStatus(item.status, item.stock);
    const isCurrentlyActive = currentStatus === "active";
    showAlert({
      type: "warning",
      title: isCurrentlyActive ? "Deshabilitar publicación" : "Habilitar publicación",
      message: isCurrentlyActive
        ? "La publicación \"" + item.name + "\" dejará de ser visible en el catálogo."
        : "La publicación \"" + item.name + "\" volverá a aparecer en el catálogo.",
      buttons: [
        { text: "Cancelar", style: "cancel" },
        {
          text: isCurrentlyActive ? "Deshabilitar" : "Habilitar",
          style: isCurrentlyActive ? "destructive" : "default",
          onPress: async () => {
            setIsToggling(item.id);
            try {
              const updated = await toggleProductState(item.id);
              setListings(prev =>
                prev.map(l =>
                  l.id === item.id ? { ...l, status: updated.state, stock: updated.stock } : l
                )
              );
              showAlert({
                type: "success",
                title: isCurrentlyActive ? "Publicación deshabilitada" : "Publicación habilitada",
                message: isCurrentlyActive
                  ? "La publicación ya no es visible en el catálogo."
                  : "La publicación vuelve a ser visible en el catálogo.",
              });
            } catch (err) {
              showAlert({ type: "error", title: "Error", message: "No se pudo cambiar el estado de la publicación" });
            } finally {
              setIsToggling(null);
            }
          },
        },
      ],
    });
  };

  const counts: Record<ListingStatus, number> = {
    active: listings.filter((l) => mapStatus(l.status, l.stock) === "active").length,
    no_stock: listings.filter((l) => mapStatus(l.status, l.stock) === "no_stock").length,
    disabled: listings.filter((l) => mapStatus(l.status, l.stock) === "disabled").length,
  };

  const filteredListings = listings.filter((l) => mapStatus(l.status, l.stock) === selectedTab);

  if (isLoading) {
    return (
      <ScreenLoader
        title="Cargando publicaciones..."
        subtitle="Obteniendo tus productos activos"
        icon="pricetag-outline"
      />
    );
  }

  if (loadError) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle-outline" size={56} color="#d6d3d1" />
        <Text style={styles.loadErrorText}>{loadError}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadListings}>
          <Text style={styles.retryButtonText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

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
          </View>
        </View>
      </SafeAreaView>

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
          const status = mapStatus(item.status, item.stock);
          const currentStatus = status;
          const isCurrentlyActive = currentStatus === "active";
          const isLowStock = item.stock > 0 && item.stock <= LOW_STOCK_THRESHOLD;
          const isNoStock = item.stock === 0;
          const isDisabled = status === "disabled";

          return (
            <TouchableOpacity
              style={styles.listingRow}
              activeOpacity={0.7}
              onPress={() => router.push(`/product/${item.id}`)}
            >
              <View style={styles.listingImage}>
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.previewImage} resizeMode="cover" />
                ) : (
                  <Ionicons name="image-outline" size={28} color="#d6d3d1" />
                )}
              </View>

              <View style={styles.listingInfo}>
                <Text
                  style={[styles.listingName, isDisabled && styles.listingNameDisabled]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                <Text
                  style={[styles.listingPrice, isDisabled && styles.listingPriceDisabled]}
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
                {currentStatus !== "no_stock" && (
                  <TouchableOpacity
                    style={[
                      styles.toggleActionButton,
                      isCurrentlyActive ? styles.toggleButtonActive : styles.toggleButtonDisabled,
                    ]}
                    onPress={() => handleToggleState(item)}
                    disabled={isToggling === item.id || isDeleting === item.id}
                  >
                    {isToggling === item.id ? (
                      <ActivityIndicator size="small" color={isCurrentlyActive ? "#c2410c" : "#16a34a"} />
                    ) : (
                      <Ionicons
                        name={isCurrentlyActive ? "eye-outline" : "eye-off-outline"}
                        size={18}
                        color={isCurrentlyActive ? "#c2410c" : "#16a34a"}
                      />
                    )}
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={styles.deleteActionButton}
                  onPress={() => handleDeleteListing(item)}
                  disabled={isDeleting === item.id || isToggling === item.id}
                >
                  {isDeleting === item.id ? (
                    <ActivityIndicator size="small" color="#dc2626" />
                  ) : (
                    <Ionicons name="trash-outline" size={20} color="#dc2626" />
                  )}
                </TouchableOpacity>
                <Ionicons name="chevron-forward" size={18} color="#a8a29e" />
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fef3c7" },
  topSafeArea: { backgroundColor: "#c2410c" },
  header: {
    backgroundColor: "#c2410c",
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerBack: { width: 22, height: 22, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerIcon: { width: 22, height: 22, alignItems: "center", justifyContent: "center" },
  tabBar: { flexDirection: "row", backgroundColor: "#ffffff", borderBottomWidth: 1, borderBottomColor: "#e7e5e4" },
  tab: { flex: 1, alignItems: "center", paddingVertical: 12 },
  tabActive: { borderBottomWidth: 2, borderBottomColor: "#c2410c" },
  tabText: { color: "#000000", fontSize: 11, fontWeight: "400" },
  tabTextActive: { color: "#c2410c", fontWeight: "600" },
  listContent: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 20 },
  divider: { height: 10 },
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
  listingImage: { width: 72, height: 80, backgroundColor: "#f9f9f9", borderRadius: 6, borderWidth: 1, borderColor: "#e7e5e4", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  previewImage: { width: "100%", height: "100%" },
  listingInfo: { flex: 1, gap: 4 },
  listingName: { color: "#1c1917", fontSize: 13, fontWeight: "400" },
  listingNameDisabled: { color: "#a8a29e" },
  listingPrice: { color: "#1c1917", fontSize: 16, fontWeight: "600" },
  listingPriceDisabled: { color: "#a8a29e" },
  stockText: { color: "#2e7820", fontSize: 12, fontWeight: "600" },
  stockTextOut: { color: "#b91c1c" },
  stockTextLow: { color: "#F59E0B" },
  stockTextDisabled: { color: "#a8a29e" },
  listingActions: { flexDirection: "row", alignItems: "center", gap: 12 },
  toggleActionButton: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  toggleButtonActive: { backgroundColor: "#fff7ed", borderColor: "#fdba74" },
  toggleButtonDisabled: { backgroundColor: "#f0fdf4", borderColor: "#86efac" },
  deleteActionButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#fef2f2", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#fecaca" },
  emptyState: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyText: { color: "#78716c", fontSize: 14 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fef3c7", gap: 12, paddingHorizontal: 24 },
  loadingText: { marginTop: 12, color: "#7c2d12", fontWeight: "600" },
  loadErrorText: { color: "#57534e", fontSize: 14, textAlign: "center" },
  retryButton: { backgroundColor: "#c2410c", borderRadius: 8, paddingHorizontal: 20, paddingVertical: 10, marginTop: 4 },
  retryButtonText: { color: "#ffffff", fontSize: 13, fontWeight: "700" },
});

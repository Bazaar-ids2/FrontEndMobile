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
import Animated, { FadeInDown } from "react-native-reanimated";
import { COLORS, BORDER_RADIUS, SHADOWS } from "@constants/colors";
import { SPACING } from "@constants/spacing";

type ListingStatus = "active" | "no_stock" | "disabled";

interface Listing {
  id: string;
  name: string;
  price: number;
  stock: number;
  status: string;
  image: string | null;
}

const LOW_STOCK_THRESHOLD = 5;

const TABS: { key: ListingStatus; label: (count: number) => string }[] = [
  { key: "active",   label: (n) => `Activas (${n})` },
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
      setListings(data.map(item => ({
        id: item.id,
        name: item.name,
        price: item.price,
        stock: item.stock ?? 0,
        status: item.status ?? "ENABLE",
        image: item.image,
      })));
    } catch (err) {
      setLoadError(getErrorMessage(err, "No se pudieron cargar tus publicaciones. Intentá de nuevo."));
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => { loadListings(); }, [loadListings]);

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
              showAlert({ type: "success", title: "Publicación eliminada", message: "La publicación se eliminó correctamente." });
            } catch {
              showAlert({ type: "error", title: "Error", message: "No se pudo eliminar la publicación" });
            } finally {
              setIsDeleting(null);
            }
          },
        },
      ],
    });
  };

  const handleToggleState = (item: Listing) => {
    const isCurrentlyActive = mapStatus(item.status, item.stock) === "active";
    showAlert({
      type: "warning",
      title: isCurrentlyActive ? "Deshabilitar publicación" : "Habilitar publicación",
      message: isCurrentlyActive
        ? `"${item.name}" dejará de ser visible en el catálogo.`
        : `"${item.name}" volverá a aparecer en el catálogo.`,
      buttons: [
        { text: "Cancelar", style: "cancel" },
        {
          text: isCurrentlyActive ? "Deshabilitar" : "Habilitar",
          style: isCurrentlyActive ? "destructive" : "default",
          onPress: async () => {
            setIsToggling(item.id);
            try {
              const updated = await toggleProductState(item.id);
              setListings(prev => prev.map(l => l.id === item.id ? { ...l, status: updated.state, stock: updated.stock } : l));
              showAlert({
                type: "success",
                title: isCurrentlyActive ? "Publicación deshabilitada" : "Publicación habilitada",
                message: isCurrentlyActive ? "El producto ya no es visible." : "El producto vuelve a ser visible.",
              });
            } catch {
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
    active:   listings.filter(l => mapStatus(l.status, l.stock) === "active").length,
    no_stock: listings.filter(l => mapStatus(l.status, l.stock) === "no_stock").length,
    disabled: listings.filter(l => mapStatus(l.status, l.stock) === "disabled").length,
  };

  const filteredListings = listings.filter(l => mapStatus(l.status, l.stock) === selectedTab);

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <ScreenLoader
        title="Cargando publicaciones..."
        subtitle="Obteniendo tus productos activos"
        icon="pricetag-outline"
      />
    );
  }

  // ── Error ──────────────────────────────────────────────────────────────────
  if (loadError) {
    return (
      <View style={styles.feedbackContainer}>
        <StatusBar style="light" backgroundColor={COLORS.primary} />
        <View style={styles.feedbackIconWrap}>
          <Ionicons name="alert-circle-outline" size={36} color={COLORS.primary} />
        </View>
        <Text style={styles.feedbackTitle}>No pudimos cargar</Text>
        <Text style={styles.feedbackSubtitle}>{loadError}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadListings}>
          <Text style={styles.retryBtnText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* ── Header Hero ── */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.navBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Mis Publicaciones</Text>
            <Text style={styles.headerSubtitle}>{listings.length} productos en total</Text>
          </View>
          <TouchableOpacity style={styles.headerAction} onPress={() => router.push("/vouchers")}>
            <Ionicons name="ticket-outline" size={20} color={COLORS.white} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* ── Tabs ── */}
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

      {/* ── List ── */}
      <FlatList
        data={filteredListings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="pricetag-outline" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.emptyTitle}>
              {selectedTab === "active"
                ? "No tenés publicaciones activas"
                : selectedTab === "no_stock"
                  ? "No tenés publicaciones sin stock"
                  : "No tenés publicaciones deshabilitadas"}
            </Text>
            <Text style={styles.emptySubtitle}>
              {selectedTab === "active" ? "Publicá tu primer producto para empezar a vender" : ""}
            </Text>
            {selectedTab === "active" && (
              <TouchableOpacity style={styles.newListingBtn} onPress={() => router.push("/new-listing")}>
                <Ionicons name="add" size={16} color={COLORS.white} />
                <Text style={styles.newListingBtnText}>Nueva publicación</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.divider} />}
        renderItem={({ item, index }) => {
          const status = mapStatus(item.status, item.stock);
          const isCurrentlyActive = status === "active";
          const isLowStock = item.stock > 0 && item.stock <= LOW_STOCK_THRESHOLD;
          const isNoStock = item.stock === 0;
          const isDisabled = status === "disabled";
          const isActionLoading = isDeleting === item.id || isToggling === item.id;

          return (
            <Animated.View entering={FadeInDown.delay(index * 40).duration(300)}>
              <TouchableOpacity
                style={[styles.listingCard, isDisabled && styles.listingCardDisabled]}
                activeOpacity={0.78}
                onPress={() => router.push(`/product/${item.id}`)}
                disabled={isActionLoading}
              >
                {/* Thumbnail */}
                <View style={styles.thumbnail}>
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.thumbnailImage} resizeMode="cover" />
                  ) : (
                    <Ionicons name="image-outline" size={26} color={COLORS.gray[300]} />
                  )}
                  {isDisabled && (
                    <View style={styles.disabledOverlay}>
                      <Ionicons name="eye-off" size={14} color={COLORS.white} />
                    </View>
                  )}
                </View>

                {/* Info */}
                <View style={styles.info}>
                  <Text style={[styles.listingName, isDisabled && styles.textMuted]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.listingPrice, isDisabled && styles.textMuted]}>
                    $ {item.price.toLocaleString("es-AR")}
                  </Text>
                  <View style={styles.stockRow}>
                    {(isLowStock || isNoStock) && (
                      <Ionicons
                        name={isNoStock ? "alert-circle" : "warning"}
                        size={12}
                        color={isNoStock ? COLORS.error : COLORS.warning}
                      />
                    )}
                    <Text style={[
                      styles.stockText,
                      isNoStock && styles.stockOut,
                      isLowStock && !isNoStock && styles.stockLow,
                      isDisabled && styles.textMuted,
                    ]}>
                      {isNoStock ? "Sin stock" : isLowStock ? `⚠ Stock bajo: ${item.stock}` : `Stock: ${item.stock}`}
                    </Text>
                  </View>
                </View>

                {/* Actions */}
                <View style={styles.actions}>
                  {status !== "no_stock" && (
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        isCurrentlyActive ? styles.actionBtnWarn : styles.actionBtnSuccess,
                      ]}
                      onPress={() => handleToggleState(item)}
                      disabled={isActionLoading}
                    >
                      {isToggling === item.id ? (
                        <ActivityIndicator size="small" color={isCurrentlyActive ? COLORS.primary : COLORS.success} />
                      ) : (
                        <Ionicons
                          name={isCurrentlyActive ? "eye-outline" : "eye-off-outline"}
                          size={16}
                          color={isCurrentlyActive ? COLORS.primary : COLORS.success}
                        />
                      )}
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    style={[styles.actionBtn, styles.actionBtnDanger]}
                    onPress={() => handleDeleteListing(item)}
                    disabled={isActionLoading}
                  >
                    {isDeleting === item.id ? (
                      <ActivityIndicator size="small" color={COLORS.error} />
                    ) : (
                      <Ionicons name="trash-outline" size={16} color={COLORS.error} />
                    )}
                  </TouchableOpacity>

                  <Ionicons name="chevron-forward" size={16} color={COLORS.gray[300]} />
                </View>
              </TouchableOpacity>
            </Animated.View>
          );
        }}
      />

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => router.push("/new-listing")} activeOpacity={0.85}>
        <Ionicons name="add" size={26} color={COLORS.white} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.primaryContainer },
  topSafeArea: { backgroundColor: COLORS.primary },

  // Header
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING[4],
    paddingTop: SPACING[3],
    paddingBottom: SPACING[4],
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[3],
  },
  navBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  headerCenter: { flex: 1 },
  headerTitle: { color: COLORS.white, fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  headerSubtitle: { color: "rgba(255,255,255,0.65)", fontSize: 11, fontWeight: "500", marginTop: 1 },
  headerAction: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },

  // Tabs
  tabBar: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderBottomWidth: 1, borderBottomColor: COLORS.gray[100],
  },
  tab: { flex: 1, alignItems: "center", paddingVertical: SPACING[3] },
  tabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { color: COLORS.gray[500], fontSize: 11, fontWeight: "500" },
  tabTextActive: { color: COLORS.primary, fontWeight: "700" },

  // List
  listContent: { padding: SPACING[4], paddingBottom: 100 },
  divider: { height: SPACING[3] },

  // Listing card
  listingCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[3],
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING[4],
    ...SHADOWS.sm,
  },
  listingCardDisabled: { opacity: 0.6 },
  thumbnail: {
    width: 72, height: 72,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[50],
    borderWidth: 1, borderColor: COLORS.gray[100],
    alignItems: "center", justifyContent: "center",
    overflow: "hidden", position: "relative",
  },
  thumbnailImage: { width: "100%", height: "100%" },
  disabledOverlay: {
    position: "absolute", inset: 0,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  info: { flex: 1, gap: 3 },
  listingName: { color: COLORS.gray[900], fontSize: 14, fontWeight: "600", letterSpacing: -0.2 },
  listingPrice: { color: COLORS.primary, fontSize: 16, fontWeight: "800", letterSpacing: -0.4 },
  stockRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  stockText: { color: COLORS.success, fontSize: 12, fontWeight: "600" },
  stockOut: { color: COLORS.error },
  stockLow: { color: COLORS.warning },
  textMuted: { color: COLORS.gray[400] },

  // Action buttons
  actions: { flexDirection: "row", alignItems: "center", gap: SPACING[2] },
  actionBtn: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1,
  },
  actionBtnWarn: { backgroundColor: COLORS.primaryContainer, borderColor: "rgba(194,65,12,0.2)" },
  actionBtnSuccess: { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" },
  actionBtnDanger: { backgroundColor: COLORS.errorLighter, borderColor: "rgba(220,38,38,0.2)" },

  // FAB
  fab: {
    position: "absolute", bottom: 28, right: 20,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: "center", justifyContent: "center",
    ...SHADOWS.lg, shadowColor: COLORS.primary,
  },

  // Empty state
  emptyState: { alignItems: "center", paddingTop: 60, gap: SPACING[3] },
  emptyIconWrap: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: COLORS.primaryContainer,
    borderWidth: 1, borderColor: "rgba(194,65,12,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  emptyTitle: { color: COLORS.gray[800], fontSize: 16, fontWeight: "700", textAlign: "center" },
  emptySubtitle: { color: COLORS.gray[500], fontSize: 13, textAlign: "center", lineHeight: 19 },
  newListingBtn: {
    flexDirection: "row", alignItems: "center", gap: SPACING[2],
    backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING[5], paddingVertical: SPACING[3],
    marginTop: SPACING[2], ...SHADOWS.md, shadowColor: COLORS.primary,
  },
  newListingBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },

  // Feedback
  feedbackContainer: {
    flex: 1, alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.primaryContainer, padding: SPACING[8], gap: SPACING[3],
  },
  feedbackIconWrap: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: COLORS.primaryContainer,
    borderWidth: 1, borderColor: "rgba(194,65,12,0.15)",
    alignItems: "center", justifyContent: "center", marginBottom: SPACING[2],
  },
  feedbackTitle: { fontSize: 17, fontWeight: "800", color: COLORS.gray[900], letterSpacing: -0.3 },
  feedbackSubtitle: { fontSize: 14, color: COLORS.gray[500], textAlign: "center", lineHeight: 20 },
  retryBtn: {
    marginTop: SPACING[2], backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING[6], paddingVertical: SPACING[3],
    ...SHADOWS.md, shadowColor: COLORS.primary,
  },
  retryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },
});

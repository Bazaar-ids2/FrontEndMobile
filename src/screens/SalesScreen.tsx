import { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { getOrdersBySeller } from "@services/orders";
import { getProductById, getSellerListings } from "@services/products";
import { getErrorMessage , formatPrice} from "@utils/index";
import Animated, { FadeInUp } from "react-native-reanimated";
import { AppColors, getStatusColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { ScreenLoader } from "@components/ScreenLoader";
import type { OrderApi, OrderApiStatus, ProductCardItem, ProductDetailItem } from "@/types";
import { NotificationBell, FadeInImage } from "@components/index";

// ── Status config (theme-aware) ──────────────────────────────────────────────
type SaleStatusVisual = { label: string; color: string; bg: string; icon: string };

const makeStatusConfig = (COLORS: AppColors): Record<OrderApiStatus, SaleStatusVisual> => {
  const s = getStatusColors(COLORS);
  return {
    PENDING_PAYMENT:    { label: "Pendiente de pago",  color: s.warning.fg, bg: s.warning.bg, icon: "card-outline" },
    CONFIRMED:          { label: "Confirmada",          color: s.success.fg, bg: s.success.bg, icon: "checkmark-circle-outline" },
    IN_PREPARATION:     { label: "En preparación",     color: s.primary.fg, bg: s.primary.bg, icon: "construct-outline" },
    SHIPPED:            { label: "Enviada",             color: s.info.fg,    bg: s.info.bg,    icon: "bicycle-outline" },
    DELIVERED:          { label: "Entregada",           color: s.success.fg, bg: s.success.bg, icon: "bag-check-outline" },
    CANCELLED:          { label: "Cancelada",           color: s.error.fg,   bg: s.error.bg,   icon: "close-circle-outline" },
    PAYMENT_REJECTED:   { label: "Pago rechazado",     color: s.error.fg,   bg: s.error.bg,   icon: "card-outline" },
    REFUND_IN_PROGRESS: { label: "Reembolso en curso", color: s.neutral.fg, bg: s.neutral.bg, icon: "refresh-outline" },
    REFUND_PROCESSED:   { label: "Reembolsada",        color: s.neutral.fg, bg: s.neutral.bg, icon: "checkmark-done-outline" },
  };
};

const LOW_STOCK_THRESHOLD = 5;

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("es-AR", {
      day: "2-digit", month: "short", year: "numeric",
    });
  } catch { return dateStr; }
};

// ── Component ─────────────────────────────────────────────────────────────
export const SalesScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const STATUS_CONFIG = makeStatusConfig(COLORS);
  const router = useRouter();
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderApi[]>([]);
  const [listings, setListings] = useState<ProductCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sellerId = user ? Number(user.id) : null;

  const loadData = useCallback(async (showLoader = true) => {
    if (!sellerId) return;
    if (showLoader) setIsLoading(true);
    setError(null);
    try {
      const [ordersData, listingsData] = await Promise.all([
        getOrdersBySeller(sellerId),
        getSellerListings(sellerId, 0, 10),
      ]);

      // Enumerate unique product IDs that need images
      const productIdsToFetch = new Set<number>();
      ordersData.forEach(order => {
        order.items.forEach(item => {
          if (!item.image) {
            productIdsToFetch.add(item.productId);
          }
        });
      });

      // Fetch all unique product details in parallel
      const productResults = new Map<number, ProductDetailItem | null>();
      await Promise.all(
        Array.from(productIdsToFetch).map(async (id) => {
          try {
            const product = await getProductById(id);
            productResults.set(id, product);
          } catch {
            productResults.set(id, null);
          }
        })
      );

      // Map back to orders
      const ordersWithImages = ordersData.map(order => ({
        ...order,
        items: order.items.map(item => {
          if (item.image) return item;
          const product = productResults.get(item.productId);
          return { ...item, image: product?.images?.[0] ?? null };
        })
      }));

      const sortedWithImages = [...ordersWithImages].sort((a, b) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tB - tA;
      });

      setOrders(sortedWithImages);
      setListings(listingsData);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudieron cargar las ventas. Intentá de nuevo."));
    } finally {
      setIsLoading(false);
    }
  }, [sellerId]);

  useFocusEffect(
    useCallback(() => {
      loadData(orders.length === 0);
    }, [loadData, orders.length])
  );

  const recentOrders = orders.slice(0, 5);

  const getOrderTotal = (order: OrderApi) => {
    const filtered = order.items.filter(
      (item) => item.sellerId != null && Number(item.sellerId) === Number(sellerId)
    );
    const items = filtered.length > 0 ? filtered : order.items;
    return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* ── Header ── */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.navBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={COLORS.primaryContainer} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Mis ventas</Text>
          </View>
          <NotificationBell color="#fef3c7" />
        </View>

      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <ScreenLoader
            title="Cargando ventas..."
            subtitle="Preparando tu panel de vendedor"
            icon="storefront-outline"
            style={{ minHeight: 300, flex: 0 }}
          />
        ) : error ? (
          <View style={styles.feedbackCenter}>
            <View style={styles.feedbackIconWrap}>
              <Ionicons name="alert-circle-outline" size={34} color={COLORS.primary} />
            </View>
            <Text style={styles.feedbackTitle}>No pudimos cargar</Text>
            <Text style={styles.feedbackText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => loadData()}>
              <Text style={styles.retryBtnText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* ── Quick actions ── */}
            <Animated.View entering={FadeInUp.delay(100).duration(350)}>
              <Text style={[styles.groupLabel, styles.standaloneLabel]}>Acciones rápidas</Text>
              <View style={styles.quickRow}>
                <TouchableOpacity style={styles.quickCard} activeOpacity={0.82} onPress={() => router.push("/new-listing")}>
                  <View style={styles.quickIcon}>
                    <Ionicons name="add-circle-outline" size={22} color={COLORS.primary} />
                  </View>
                  <Text style={styles.quickLabel}>Nueva publicación</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.quickCard} activeOpacity={0.82} onPress={() => router.push("/my-listings")}>
                  <View style={styles.quickIcon}>
                    <Ionicons name="pricetag-outline" size={22} color={COLORS.primary} />
                  </View>
                  <Text style={styles.quickLabel}>Mis productos</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.quickCard} activeOpacity={0.82} onPress={() => router.push("/sales-history")}>
                  <View style={styles.quickIcon}>
                    <Ionicons name="receipt-outline" size={22} color={COLORS.primary} />
                  </View>
                  <Text style={styles.quickLabel}>Ver historial</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.quickCard} activeOpacity={0.82} onPress={() => router.push("/vouchers")}>
                  <View style={styles.quickIcon}>
                    <Ionicons name="ticket-outline" size={22} color={COLORS.primary} />
                  </View>
                  <Text style={styles.quickLabel}>Mis cupones</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>

            {/* ── Recent orders ── */}
            <Animated.View entering={FadeInUp.delay(160).duration(350)} style={{ marginBottom: 16 }}>
              <View style={styles.sectionHeader}>
                <Text style={styles.groupLabel}>Últimas ventas</Text>
                {orders.length > 5 && (
                  <TouchableOpacity onPress={() => router.push("/sales-history")}>
                    <Text style={styles.seeAll}>Ver todas →</Text>
                  </TouchableOpacity>
                )}
              </View>

              {recentOrders.length === 0 ? (
                <View style={styles.emptyBox}>
                  <View style={styles.feedbackIconWrap}>
                    <Ionicons name="receipt-outline" size={30} color={COLORS.primary} />
                  </View>
                  <Text style={styles.emptyBoxTitle}>Sin ventas aún</Text>
                  <Text style={styles.emptyBoxText}>Publicá productos para empezar a vender</Text>
                </View>
              ) : (
                <View style={styles.ordersGroup}>
                  {recentOrders.map((order, index) => {
                    const cfg = STATUS_CONFIG[order.status];
                    const total = getOrderTotal(order);
                    const sellerItem = order.items.find(
                      (item) => item.sellerId != null && Number(item.sellerId) === Number(sellerId)
                    );
                    const thumb = sellerItem?.image ?? order.items.find((item) => item.image)?.image ?? null;
                    const productName = sellerItem?.productName ?? order.items[0]?.productName ?? "Orden";
                    const itemCount = order.items.length;
                    return (
                      <TouchableOpacity
                        key={order.id}
                        style={[styles.orderCard, index < recentOrders.length - 1 && styles.orderCardBorder]}
                        activeOpacity={0.8}
                        onPress={() => router.push(`/sale-detail/${order.id}`)}
                      >
                        <View style={styles.orderImageWrap}>
                          {thumb
                            ? <FadeInImage source={{ uri: thumb }} style={styles.orderImage} />
                            : <Ionicons name="bag-outline" size={22} color={COLORS.gray[300]} />}
                        </View>

                        <View style={styles.orderInfo}>
                          <View style={styles.orderTopRow}>
                            <Text style={styles.orderName} numberOfLines={1}>
                              {productName}{itemCount > 1 ? ` +${itemCount - 1}` : ""}
                            </Text>
                            <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
                              <Ionicons name={cfg.icon as keyof typeof Ionicons.glyphMap} size={11} color={cfg.color} />
                              <Text style={[styles.statusPillText, { color: cfg.color }]}>{cfg.label}</Text>
                            </View>
                          </View>
                          <Text style={styles.orderMeta}>#{order.id} · {formatDate(order.createdAt)}</Text>
                          <Text style={styles.orderTotal}>{formatPrice(total)}</Text>
                        </View>

                        <Ionicons name="chevron-forward" size={16} color={COLORS.gray[300]} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </Animated.View>

            {/* ── Active listings ── */}
            <Animated.View entering={FadeInUp.delay(220).duration(350)}>
              <View style={styles.sectionHeader}>
                <Text style={styles.groupLabel}>Publicaciones activas</Text>
                {listings.length > 3 && (
                  <TouchableOpacity onPress={() => router.push("/my-listings")}>
                    <Text style={styles.seeAll}>Ver todas →</Text>
                  </TouchableOpacity>
                )}
              </View>

              {listings.length === 0 ? (
                <View style={styles.emptyBox}>
                  <View style={styles.feedbackIconWrap}>
                    <Ionicons name="pricetag-outline" size={30} color={COLORS.primary} />
                  </View>
                  <Text style={styles.emptyBoxTitle}>Sin publicaciones</Text>
                  <Text style={styles.emptyBoxText}>Creá tu primer producto para empezar a vender</Text>
                  <TouchableOpacity style={styles.retryBtn} onPress={() => router.push("/new-listing")}>
                    <Ionicons name="add" size={14} color={COLORS.white} />
                    <Text style={styles.retryBtnText}>Publicar producto</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.ordersGroup}>
                  {listings.slice(0, 4).map((listing, index) => {
                    const isLow = (listing.stock ?? 0) <= LOW_STOCK_THRESHOLD;
                    const isOut = (listing.stock ?? 0) === 0;
                    return (
                      <TouchableOpacity
                        key={listing.id}
                        style={[styles.orderCard, index < Math.min(listings.length, 4) - 1 && styles.orderCardBorder]}
                        activeOpacity={0.8}
                        onPress={() => router.push(`/product/${listing.id}`)}
                      >
                        <View style={styles.orderImageWrap}>
                          {listing.image
                            ? <FadeInImage source={{ uri: listing.image }} style={styles.orderImage} />
                            : <Ionicons name="image-outline" size={22} color={COLORS.gray[300]} />}
                        </View>

                        <View style={styles.orderInfo}>
                          <Text style={styles.orderName} numberOfLines={1}>{listing.name}</Text>
                          <Text style={styles.orderTotal}>{formatPrice(listing.price)}</Text>
                          <View style={styles.stockRow}>
                            {(isLow || isOut) && (
                              <Ionicons
                                name={isOut ? "alert-circle-outline" : "warning-outline"}
                                size={12}
                                color={isOut ? COLORS.errorDark : COLORS.warningDark}
                              />
                            )}
                            <Text style={[styles.stockText, isOut && styles.stockOut, isLow && !isOut && styles.stockLow]}>
                              {isOut ? "Sin stock" : `Stock: ${listing.stock}`}
                            </Text>
                          </View>
                        </View>

                        <Ionicons name="chevron-forward" size={16} color={COLORS.gray[300]} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </Animated.View>

            <View style={{ height: 100 }} />
          </>
        )}
      </ScrollView>

    </View>
  );
};

// ── Styles ───────────────────────────────────────────────────────────────────
const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topSafeArea: { backgroundColor: COLORS.primary },

  // Header
  header: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14,
    backgroundColor: COLORS.primary,
  },
  navBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "transparent",
    alignItems: "center", justifyContent: "center",
  },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { color: COLORS.white, fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 20, gap: 8 },

  // Labels
  groupLabel: {
    color: COLORS.primaryDark, fontSize: 11, fontWeight: "700",
    letterSpacing: 0.8, textTransform: "uppercase",
    marginLeft: 2, opacity: 0.6,
  },
  standaloneLabel: {
    marginBottom: 10,
  },
  sectionHeader: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between", marginBottom: 10,
  },
  seeAll: { color: COLORS.primary, fontSize: 12, fontWeight: "600" },

  // Quick actions
  quickRow: { flexDirection: "row", gap: 10, marginBottom: 8 },
  quickCard: {
    flex: 1, backgroundColor: COLORS.surface, borderRadius: 16, padding: 12,
    alignItems: "center", gap: 8,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  quickIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.surfaceVariant,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.gray[100],
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 5,
    elevation: 2,
  },
  quickLabel: { color: COLORS.gray[700], fontSize: 10, fontWeight: "600", textAlign: "center", lineHeight: 13 },

  // Orders/Listings group
  ordersGroup: {
    backgroundColor: COLORS.surface, borderRadius: 20, overflow: "hidden",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  orderCard: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14,
  },
  orderCardBorder: {
    borderBottomWidth: 1, borderBottomColor: COLORS.gray[100],
  },
  orderImageWrap: {
    width: 56, height: 56, borderRadius: 12, backgroundColor: COLORS.gray[50],
    borderWidth: 1, borderColor: COLORS.gray[100],
    alignItems: "center", justifyContent: "center", overflow: "hidden",
  },
  orderImage: { width: "100%", height: "100%", resizeMode: "cover" },
  orderInfo: { flex: 1, gap: 3 },
  orderTopRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  orderName: { color: COLORS.gray[900], fontSize: 14, fontWeight: "600", flex: 1, letterSpacing: -0.2 },
  statusPill: {
    flexDirection: "row", alignItems: "center", gap: 3,
    borderRadius: 10, paddingHorizontal: 7, paddingVertical: 3, maxWidth: 120,
  },
  statusPillText: { fontSize: 9, fontWeight: "700" },
  orderMeta: { color: COLORS.gray[400], fontSize: 11 },
  orderTotal: { color: COLORS.primary, fontSize: 15, fontWeight: "800", letterSpacing: -0.3 },
  stockRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  stockText: { color: COLORS.successDark, fontSize: 12, fontWeight: "500" },
  stockLow: { color: COLORS.warningDark },
  stockOut: { color: COLORS.errorDark },

  // Empty / Feedback
  feedbackCenter: { alignItems: "center", gap: 10, paddingVertical: 40, paddingHorizontal: 24 },
  feedbackIconWrap: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: COLORS.primaryContainer,
    borderWidth: 1, borderColor: "rgba(194,65,12,0.15)",
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  feedbackTitle: { color: COLORS.gray[900], fontSize: 16, fontWeight: "700" },
  feedbackText: { color: COLORS.gray[500], fontSize: 13, textAlign: "center", lineHeight: 19 },
  emptyBox: {
    backgroundColor: COLORS.surface, borderRadius: 20, padding: 28,
    alignItems: "center", gap: 8,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  emptyBoxTitle: { color: COLORS.gray[800], fontSize: 15, fontWeight: "700" },
  emptyBoxText: { color: COLORS.gray[500], fontSize: 13, textAlign: "center" },
  retryBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    marginTop: 4, backgroundColor: COLORS.primary, borderRadius: 12,
    paddingHorizontal: 20, paddingVertical: 10,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  retryBtnText: { color: COLORS.white, fontSize: 13, fontWeight: "700" },
});

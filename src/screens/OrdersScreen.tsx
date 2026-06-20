import { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { useAppAlert } from "@context/AppAlertContext";
import { getOrdersByBuyer, updateOrderStatus } from "@services/orders";
import { getProductById } from "@services/products";
import { buildProductImageUrl } from "@services/products";
import { getErrorMessage , formatPrice} from "@utils/index";
import { ScreenLoader } from "@components/ScreenLoader";
import { AppColors, getStatusColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import type { OrderApi, OrderApiStatus } from "@/types";
import { NotificationBell, FadeInImage } from "@components/index";

// ── Status config (theme-aware) ──────────────────────────────────────────────
type OrderStatusVisual = { label: string; color: string; bg: string; icon: string; step: number };

const makeStatusConfig = (COLORS: AppColors): Record<OrderApiStatus, OrderStatusVisual> => {
  const s = getStatusColors(COLORS);
  return {
    PENDING_PAYMENT:    { label: "Pendiente de pago",  color: s.warning.fg, bg: s.warning.bg, icon: "card-outline",            step: 0 },
    CONFIRMED:          { label: "Confirmada",          color: s.success.fg, bg: s.success.bg, icon: "checkmark-circle-outline", step: 1 },
    IN_PREPARATION:     { label: "En preparación",     color: s.primary.fg, bg: s.primary.bg, icon: "construct-outline",       step: 2 },
    SHIPPED:            { label: "En camino",           color: s.info.fg,    bg: s.info.bg,    icon: "bicycle-outline",         step: 3 },
    DELIVERED:          { label: "Entregada",           color: s.success.fg, bg: s.success.bg, icon: "bag-check-outline",       step: 4 },
    CANCELLED:          { label: "Cancelada",           color: s.error.fg,   bg: s.error.bg,   icon: "close-circle-outline",    step: -1 },
    PAYMENT_REJECTED:   { label: "Pago rechazado",     color: s.error.fg,   bg: s.error.bg,   icon: "card-outline",            step: -1 },
    REFUND_IN_PROGRESS: { label: "Reembolso en curso", color: s.neutral.fg, bg: s.neutral.bg, icon: "refresh-outline",         step: -1 },
    REFUND_PROCESSED:   { label: "Reembolsada",        color: s.neutral.fg, bg: s.neutral.bg, icon: "checkmark-done-outline",  step: -1 },
  };
};

const STATUS_STEPS = ["PENDING_PAYMENT","CONFIRMED","IN_PREPARATION","SHIPPED","DELIVERED"] as OrderApiStatus[];

type StatusFilter = OrderApiStatus | null;

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: null,               label: "Todas" },
  { key: "PENDING_PAYMENT",  label: "Pendientes" },
  { key: "CONFIRMED",        label: "Confirmadas" },
  { key: "IN_PREPARATION",   label: "En preparación" },
  { key: "SHIPPED",          label: "En camino" },
  { key: "DELIVERED",        label: "Entregadas" },
  { key: "CANCELLED",        label: "Canceladas" },
];

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleDateString("es-AR", {
      day: "2-digit", month: "short", year: "numeric",
    });
  } catch { return dateStr; }
};

// ── Component ────────────────────────────────────────────────────────────────
export const OrdersScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const STATUS_CONFIG = makeStatusConfig(COLORS);
  const router = useRouter();
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderApi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<StatusFilter>(null);
  const [showReceivedModal, setShowReceivedModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const { showAlert } = useAppAlert();

  const userId = user ? Number(String(user.id).trim()) : null;

  const loadOrders = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getOrdersByBuyer(userId);
      // Ensure at least first-item thumbnail is available for list cards.
      const enriched = await Promise.all(
        data.map(async (order) => {
          const items = Array.isArray(order.items) ? [...order.items] : [];
          if (items.length === 0) {
            return order;
          }

          const first = items[0];
          if (first.image && typeof first.image === "string" && first.image.trim().length > 0) {
            return order;
          }

          try {
            const product = await getProductById(first.productId);
            items[0] = {
              ...first,
              image: product.images[0] ?? null,
            };
            return {
              ...order,
              items,
            };
          } catch {
            return order;
          }
        })
      );

      const sorted = [...enriched].sort((a, b) => {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tB - tA;
      });
      setOrders(sorted);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudieron cargar las órdenes. Intentá de nuevo."));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useFocusEffect(useCallback(() => { loadOrders(); }, [loadOrders]));

  const filteredOrders = orders.filter((o) =>
    selectedFilter ? o.status === selectedFilter : true,
  );

  const handleConfirmDelivery = async () => {
    if (!selectedOrderId || !userId) return;
    setIsUpdating(true);
    try {
      await updateOrderStatus(selectedOrderId, { status: "DELIVERED", userId });
      setShowReceivedModal(false);
      setSelectedOrderId(null);
      await loadOrders();
    } catch (err) {
      showAlert({
        type: "error",
        title: "No se pudo confirmar",
        message: getErrorMessage(err, "No se pudo confirmar la entrega. Intentá de nuevo."),
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const getOrderTotal = (order: OrderApi) => {
    const items = Array.isArray(order.items) ? order.items : [];
    const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const discount = order.discountPercentage ? (subtotal * order.discountPercentage) / 100 : 0;
    return subtotal - discount;
  };

  // ── Order Card ─────────────────────────────────────────────────────────────
  const renderOrder = ({ item }: { item: OrderApi }) => {
    const cfg = STATUS_CONFIG[item.status];
    const items = Array.isArray(item.items) ? item.items : [];
    const total = getOrderTotal(item);
    const productName = items[0]?.productName ?? "Orden";
    const itemCount = items.length;
    const rawImage = items[0]?.image;
    const thumb = buildProductImageUrl(typeof rawImage === "string" ? rawImage : null);
    const isCancelled = cfg.step < 0;
    const currentStep = cfg.step;

    return (
      <TouchableOpacity
        style={styles.orderCard}
        activeOpacity={0.82}
        onPress={() => router.push(`/order-detail/${item.id}`)}
      >
        {/* Top row: image + info */}
        <View style={styles.orderCardTop}>
          <View style={styles.orderImageWrap}>
            {thumb ? (
              <FadeInImage source={{ uri: thumb }} style={styles.orderImage} />
            ) : (
              <Ionicons name="bag-outline" size={26} color={COLORS.gray[300]} />
            )}
          </View>

          <View style={styles.orderInfoCol}>
            <Text style={styles.orderName} numberOfLines={1}>
              {productName}{itemCount > 1 ? ` + ${itemCount - 1} más` : ""}
            </Text>
            <Text style={styles.orderMeta}>
              Orden #{item.id}  ·  {itemCount} {itemCount === 1 ? "ítem" : "ítems"}
            </Text>
            <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>
          </View>

          <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
            <Ionicons name={cfg.icon as keyof typeof Ionicons.glyphMap} size={13} color={cfg.color} />
            <Text style={[styles.statusPillText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
        </View>

        {/* Progress bar (only for active orders) */}
        {!isCancelled && (
          <View style={styles.progressRow}>
            {STATUS_STEPS.map((step, i) => (
              <View key={step} style={styles.progressSegmentWrap}>
                <View
                  style={[
                    styles.progressSegment,
                    i <= currentStep && styles.progressSegmentActive,
                  ]}
                />
                {i < STATUS_STEPS.length - 1 && <View style={styles.progressGap} />}
              </View>
            ))}
          </View>
        )}

        {/* Bottom row: price + discount + action */}
        <View style={styles.orderCardBottom}>
          <View>
            {!!item.discountPercentage && item.discountPercentage > 0 && (
              <View style={styles.discountTag}>
                <Ionicons name="pricetag-outline" size={10} color={COLORS.successDark} />
                <Text style={styles.discountTagText}>{item.discountPercentage}% OFF</Text>
              </View>
            )}
            <Text style={styles.orderPriceLabel}>Total</Text>
            <Text style={styles.orderPrice}>{formatPrice(total)}</Text>
          </View>

          <View style={styles.orderActions}>
            {item.status === "PENDING_PAYMENT" && (
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => router.push(`/order-detail/${item.id}`)}
                activeOpacity={0.85}
              >
                <Ionicons name="card-outline" size={14} color={COLORS.white} />
                <Text style={styles.actionBtnText}>Pagar</Text>
              </TouchableOpacity>
            )}
            {item.status === "SHIPPED" && (
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => { setSelectedOrderId(item.id); setShowReceivedModal(true); }}
                activeOpacity={0.85}
              >
                <Ionicons name="checkmark-done-outline" size={14} color={COLORS.white} />
                <Text style={styles.actionBtnText}>Recibido</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.detailBtn}
              onPress={() => router.push(`/order-detail/${item.id}`)}
              activeOpacity={0.8}
            >
              <Text style={styles.detailBtnText}>Ver detalle</Text>
              <Ionicons name="chevron-forward" size={13} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.navBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color={COLORS.white} />
          </TouchableOpacity>
          
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Mis compras</Text>
            {!isLoading && (
              <Text style={styles.headerSubtitle}>
                {orders.length} {orders.length === 1 ? "orden" : "órdenes"}
              </Text>
            )}
          </View>

          <NotificationBell color="#fef3c7" />
        </View>
      </SafeAreaView>

      {/* Filter chips */}
      <View style={styles.filtersContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f.key ?? "all"}
              style={[styles.filterChip, selectedFilter === f.key && styles.filterChipActive]}
              onPress={() => setSelectedFilter(f.key)}
            >
              <Text style={[styles.filterChipText, selectedFilter === f.key && styles.filterChipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* List */}
      {isLoading ? (
        <ScreenLoader
          title="Cargando órdenes..."
          subtitle="Obteniendo el historial de compras"
          icon="receipt-outline"
          style={{ minHeight: 300, flex: 0 }}
        />
      ) : error ? (
        <View style={styles.feedbackCenter}>
          <View style={styles.errorIconWrap}>
            <Ionicons name="alert-circle-outline" size={36} color={COLORS.primary} />
          </View>
          <Text style={styles.feedbackTitle}>No pudimos cargar</Text>
          <Text style={styles.feedbackText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={loadOrders}>
            <Text style={styles.retryBtnText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.feedbackCenter}>
              <View style={styles.errorIconWrap}>
                <Ionicons name="bag-outline" size={36} color={COLORS.primary} />
              </View>
              <Text style={styles.feedbackTitle}>Sin órdenes</Text>
              <Text style={styles.feedbackText}>
                {selectedFilter
                  ? `No tenés órdenes con ese estado`
                  : "Aún no realizaste ninguna compra"}
              </Text>
            </View>
          }
          renderItem={renderOrder}
        />
      )}

      {/* Confirm delivery modal */}
      <Modal visible={showReceivedModal} transparent animationType="slide" onRequestClose={() => setShowReceivedModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons name="bag-check-outline" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.modalTitle}>¿Ya lo recibiste?</Text>
            <Text style={styles.modalSubtitle}>
              Confirmá sólo si tenés el producto en tus manos. El vendedor recibirá el pago.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecBtn}
                onPress={() => setShowReceivedModal(false)}
                disabled={isUpdating}
              >
                <Text style={styles.modalSecBtnText}>Todavía no</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalPrimBtn, isUpdating && { opacity: 0.6 }]}
                onPress={handleConfirmDelivery}
                disabled={isUpdating}
              >
                {isUpdating
                  ? <ActivityIndicator size="small" color={COLORS.white} />
                  : <Text style={styles.modalPrimBtnText}>Sí, lo recibí</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// ── Styles ───────────────────────────────────────────────────────────────────
const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topSafeArea: { backgroundColor: COLORS.primary },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    backgroundColor: COLORS.primary,
  },
  navBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: {
    color: COLORS.white, fontSize: 17, fontWeight: "800", letterSpacing: -0.3,
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.65)", fontSize: 11, fontWeight: "500", marginTop: 1,
  },

  // Filters
  filtersContainer: { paddingTop: 12, paddingBottom: 8, paddingLeft: 14 },
  filtersRow: { gap: 8, paddingRight: 14 },
  filterChip: {
    backgroundColor: COLORS.surface,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 1, borderColor: COLORS.gray[200],
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterChipText: { color: COLORS.gray[600], fontSize: 12, fontWeight: "600" },
  filterChipTextActive: { color: COLORS.white },

  // List
  listContent: { padding: 14, paddingBottom: 100, gap: 14 },

  // Order Card
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07, shadowRadius: 10,
    elevation: 4,
    gap: 14,
  },
  orderCardTop: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  orderImageWrap: {
    width: 68, height: 68, borderRadius: 14,
    backgroundColor: COLORS.gray[50],
    borderWidth: 1, borderColor: COLORS.gray[100],
    alignItems: "center", justifyContent: "center", overflow: "hidden",
  },
  orderImage: { width: "100%", height: "100%", resizeMode: "cover" },
  orderInfoCol: { flex: 1, gap: 3 },
  orderName: {
    color: COLORS.gray[900], fontSize: 14, fontWeight: "700", letterSpacing: -0.2,
  },
  orderMeta: { color: COLORS.gray[500], fontSize: 11, fontWeight: "500" },
  orderDate: { color: COLORS.gray[400], fontSize: 11 },
  statusPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5,
    maxWidth: 130, alignSelf: "flex-start",
  },
  statusPillText: { fontSize: 10, fontWeight: "700", flexShrink: 1 },

  // Progress
  progressRow: { flexDirection: "row", alignItems: "center", gap: 0 },
  progressSegmentWrap: { flexDirection: "row", flex: 1, alignItems: "center" },
  progressSegment: {
    flex: 1, height: 4, borderRadius: 2, backgroundColor: COLORS.gray[100],
  },
  progressSegmentActive: { backgroundColor: COLORS.primary },
  progressGap: { width: 3 },

  // Bottom
  orderCardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  discountTag: {
    flexDirection: "row", alignItems: "center", gap: 3,
    alignSelf: "flex-start", marginBottom: 3,
  },
  discountTagText: { color: COLORS.successDark, fontSize: 10, fontWeight: "700" },
  orderPriceLabel: { color: COLORS.gray[400], fontSize: 10, fontWeight: "600" },
  orderPrice: { color: COLORS.primary, fontSize: 20, fontWeight: "800", letterSpacing: -0.5 },
  orderActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: COLORS.primary, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 3,
  },
  actionBtnText: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
  detailBtn: {
    flexDirection: "row", alignItems: "center", gap: 2,
    paddingHorizontal: 8, paddingVertical: 6,
  },
  detailBtnText: { color: COLORS.primary, fontSize: 12, fontWeight: "600" },

  // Feedback
  feedbackCenter: {
    flex: 1, alignItems: "center", justifyContent: "center", gap: 10, padding: 32,
  },
  errorIconWrap: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: COLORS.primaryContainer,
    borderWidth: 1, borderColor: "rgba(194,65,12,0.15)",
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  feedbackTitle: { color: COLORS.gray[900], fontSize: 17, fontWeight: "700", letterSpacing: -0.3 },
  feedbackText: { color: COLORS.gray[500], fontSize: 14, textAlign: "center", lineHeight: 20 },
  retryBtn: {
    marginTop: 4, backgroundColor: COLORS.primary, borderRadius: 12,
    paddingHorizontal: 24, paddingVertical: 10,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  retryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },

  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    padding: 28, paddingBottom: 40, alignItems: "center", gap: 8,
  },
  modalIconWrap: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: COLORS.primaryContainer,
    borderWidth: 1, borderColor: "rgba(194,65,12,0.15)",
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  modalTitle: {
    color: COLORS.gray[900], fontSize: 20, fontWeight: "800",
    letterSpacing: -0.4, textAlign: "center",
  },
  modalSubtitle: {
    color: COLORS.gray[500], fontSize: 13, lineHeight: 20,
    textAlign: "center", paddingHorizontal: 8,
  },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 10, width: "100%" },
  modalSecBtn: {
    flex: 1, height: 50, borderRadius: 14, borderWidth: 1.5,
    borderColor: COLORS.gray[200], alignItems: "center", justifyContent: "center",
  },
  modalSecBtnText: { color: COLORS.gray[700], fontSize: 15, fontWeight: "600" },
  modalPrimBtn: {
    flex: 1, height: 50, borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: "center", justifyContent: "center",
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  modalPrimBtnText: { color: COLORS.white, fontSize: 15, fontWeight: "700" },
});

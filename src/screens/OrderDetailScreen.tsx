import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as WebBrowser from "expo-web-browser";
import { useAuth } from "@context/AuthContext";
import { useAppAlert } from "@context/AppAlertContext";
import { getInitials, getErrorMessage , formatPrice} from "@utils/index";
import { getOrderById, updateOrderStatus, createOrderPreference } from "@services/orders";
import { getProductById } from "@services/products";
import { getPublicProfile } from "@services/users";
import type { OrderApi, OrderApiStatus, PublicUserResponse } from "@/types";
import { NotificationBell, FadeInImage } from "@components/index";
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";

type TimelineStatus = OrderApiStatus;

interface TimelineEntry {
  status: TimelineStatus;
  label: string;
  reached: boolean;
  trackingCode?: string;
  date?: string;
}

const TIMELINE_CONFIG: Record<
  TimelineStatus,
  { icon: keyof typeof Ionicons.glyphMap; activeColor: string }
> = {
  PENDING_PAYMENT: { icon: "cash-outline", activeColor: "#d97706" }, // Amber for pending
  CONFIRMED: { icon: "checkmark-circle-outline", activeColor: "#2e7820" }, // Green
  IN_PREPARATION: { icon: "sync-circle", activeColor: "#2e7820" }, // Green
  SHIPPED: { icon: "airplane-outline", activeColor: "#2e7820" }, // Green
  DELIVERED: { icon: "checkmark-done-circle-outline", activeColor: "#2e7820" }, // Green
  PAYMENT_REJECTED: { icon: "close-circle-outline", activeColor: "#b91c1c" }, // Red
  CANCELLED: { icon: "ban-outline", activeColor: "#b91c1c" }, // Red
  REFUND_IN_PROGRESS: { icon: "time-outline", activeColor: "#b91c1c" }, // Red
  REFUND_PROCESSED: { icon: "checkmark-done-outline", activeColor: "#b91c1c" }, // Red
};

const STATUS_ORDER: OrderApiStatus[] = [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "IN_PREPARATION",
  "SHIPPED",
  "DELIVERED",
];

const STATUS_LABELS: Record<OrderApiStatus, string> = {
  PENDING_PAYMENT: "Pendiente de pago",
  CONFIRMED: "Confirmada",
  IN_PREPARATION: "En preparación",
  SHIPPED: "Enviada",
  DELIVERED: "Entregada",
  PAYMENT_REJECTED: "Pago rechazado",
  CANCELLED: "Cancelada",
  REFUND_IN_PROGRESS: "Reembolso en proceso",
  REFUND_PROCESSED: "Reembolso procesado",
};

const formatTimestamp = (dateStr?: string): string => {
  if (!dateStr) return "";
  try {
    return new Date(dateStr).toLocaleString("es-AR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
};

const buildTimeline = (order: OrderApi): TimelineEntry[] => {
  const status = order.status;
  const isErrorState = ["PAYMENT_REJECTED", "CANCELLED", "REFUND_IN_PROGRESS", "REFUND_PROCESSED"].includes(status);
  
  const historyMap = new Map<string, string>();
  order.statusHistory?.forEach(h => {
    historyMap.set(h.status, h.timestamp);
  });

  const getStatusDate = (s: OrderApiStatus) => {
    const historyDate = historyMap.get(s);
    if (historyDate) return formatTimestamp(historyDate);
    // Fallback for current state if history is missing for some reason
    if (s === order.status) return formatTimestamp(order.updatedAt ?? order.createdAt);
    return undefined;
  };

  if (isErrorState) {
    // Show only history up to the current error status, sorted chronologically
    const sortedHistory = [...(order.statusHistory || [])].sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    
    return sortedHistory.map(h => ({
      status: h.status,
      label: STATUS_LABELS[h.status],
      reached: true,
      date: formatTimestamp(h.timestamp),
    }));
  }

  // Success path: Always show the full STATUS_ORDER (including PENDING_PAYMENT)
  const currentIndex = STATUS_ORDER.indexOf(status);
  
  return STATUS_ORDER.map((stepStatus, index) => {
    // In success path, a state is reached if its index is <= current status index
    const isReached = currentIndex !== -1 && index <= currentIndex;
    const date = isReached ? getStatusDate(stepStatus) : undefined;

    return {
      status: stepStatus,
      label: STATUS_LABELS[stepStatus],
      reached: isReached,
      trackingCode: stepStatus === "SHIPPED" ? order.trackingCode : undefined,
      date,
    };
  });
};

export const OrderDetailScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderApi | null>(null);
  const [profiles, setProfiles] = useState<Record<number, PublicUserResponse>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showReceivedModal, setShowReceivedModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const userId = user ? Number(user.id) : null;
  const { showAlert } = useAppAlert();

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getOrderById(Number(id));
      console.log("[OrderDetail] Order data loaded:", JSON.stringify(data));
      
      // 1. Fetch product details for all items to get images and seller IDs
      const productPromises = data.items.map(async (item) => {
        try {
          const productInfo = await getProductById(item.productId);
          return { 
            ...item, 
            image: productInfo.images[0] || null,
            sellerId: item.sellerId || productInfo.sellerId,
            sellerName: item.sellerName || productInfo.seller.name
          };
        } catch (e) {
          console.warn(`[OrderDetail] Could not fetch product ${item.productId}:`, e);
          return { ...item, image: null };
        }
      });

      const updatedItems = await Promise.all(productPromises);

      // 2. Now that we have all sellerIds, fetch their profiles
      const uniqueSellerIds = Array.from(new Set(updatedItems.map(i => i.sellerId))).filter(Boolean) as number[];
      const profilePromises = [data.buyerId, ...uniqueSellerIds].map(async (uid) => {
        try {
          const p = await getPublicProfile(uid);
          return { uid, p };
        } catch {
          return { uid, p: null };
        }
      });

      const profilesResults = await Promise.all(profilePromises);

      const profilesMap: Record<number, PublicUserResponse> = {};
      profilesResults.forEach(res => {
        if (res.p) profilesMap[res.uid] = res.p;
      });

      setProfiles(profilesMap);
      setOrder({ ...data, items: updatedItems });
    } catch (err) {
      setError(
        getErrorMessage(err, "Hubo un problema al cargar los detalles de la orden. Intentá de nuevo.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleConfirmDelivery = async () => {
    if (!order || !userId) return;
    setIsUpdating(true);
    try {
      await updateOrderStatus(order.id, {
        status: "DELIVERED",
        userId,
      });
      setShowReceivedModal(false);
      await loadOrder();
    } catch (err) {
      showAlert({
        type: "error",
        title: "No se pudo confirmar",
        message: getErrorMessage(err, "No se pudo confirmar la entrega. Por favor, intentá de nuevo."),
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order || !userId) return;
    setIsUpdating(true);
    try {
      await updateOrderStatus(order.id, {
        status: "CANCELLED",
        userId,
      });
      setShowCancelModal(false);
      await loadOrder();
    } catch (err) {
      showAlert({
        type: "error",
        title: "No se pudo cancelar",
        message: getErrorMessage(err, "No se pudo cancelar la orden. Por favor, intentá de nuevo."),
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const canConfirmDelivery = order?.status === "SHIPPED";
  const canCancel = order?.status === "CONFIRMED" || order?.status === "IN_PREPARATION";
  const canPay = order?.status === "PENDING_PAYMENT" || order?.status === "PAYMENT_REJECTED";
  const timeline = order ? buildTimeline(order) : [];

  const handlePay = async () => {
    if (!order) return;
    
    // Check if we already have a payment URL from the order details
    if (order.paymentUrl) {
      console.log("[OrderDetail] Using existing paymentUrl:", order.paymentUrl);
      await WebBrowser.openBrowserAsync(order.paymentUrl);
      return;
    }

    const orderId = order.id || order.orderId;
    if (!orderId) {
      showAlert({
        type: "error",
        title: "Error",
        message: "No se encontró el ID de la orden",
      });
      return;
    }

    setIsUpdating(true);
    try {
      const paymentUrl = await createOrderPreference(orderId);
      await WebBrowser.openBrowserAsync(paymentUrl);
    } catch (err) {
      showAlert({
        type: "error",
        title: "No se pudo iniciar el pago",
        message: getErrorMessage(err, "No se pudo iniciar el pago. Por favor, intentá de nuevo."),
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBack}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Detalle de orden</Text>
          <NotificationBell color="#fef3c7" />
        </View>
      </SafeAreaView>

      {isLoading ? (
        <View style={styles.feedbackState}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.feedbackText}>Cargando orden...</Text>
        </View>
      ) : error || !order ? (
        <View style={styles.feedbackState}>
          <Text style={styles.feedbackText}>{error ?? "Orden no encontrada"}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadOrder}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Order number + summary */}
            <View style={styles.card}>
              <Text style={styles.orderNumber}>
                Orden #{order.id}
              </Text>
              {order.createdAt ? (
                <Text style={[styles.sectionLabel, { marginBottom: 0, marginTop: 4 }]}>
                  {new Date(order.createdAt).toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" })}
                </Text>
              ) : null}
            </View>

            {/* Seller(s) info */}
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>
                {Array.from(new Set(order.items.map(item => item.sellerId))).length > 1 ? "Vendedores" : "Vendedor"}
              </Text>

              {/* Unique Sellers info */}
              {Array.from(new Set(order.items.map(item => item.sellerId))).map((sellerId, index) => {
                const isBlocked = profiles[sellerId]?.is_blocked;
                return (
                  <TouchableOpacity 
                    key={`seller-${sellerId}`}
                    style={[styles.participantRow, index > 0 && { marginTop: 12 }, isBlocked && styles.participantRowDisabled]}
                    onPress={() => !isBlocked && router.push(`/user/${sellerId}`)}
                    disabled={isBlocked}
                  >
                    <View style={[styles.participantAvatar, isBlocked && styles.participantAvatarBlocked]}>
                      {profiles[sellerId]?.profile_picture_url ? (
                        <FadeInImage source={{ uri: profiles[sellerId].profile_picture_url }} style={styles.participantAvatarImage} />
                      ) : (
                        <Text style={styles.participantAvatarText}>
                          {getInitials(isBlocked ? "Usuario Bloqueado" : (profiles[sellerId]?.name || order.items.find(i => i.sellerId === sellerId)?.sellerName))}
                        </Text>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.participantName, isBlocked && styles.participantNameBlocked]}>
                        {isBlocked ? "Usuario bloqueado" : (profiles[sellerId]?.name || order.items.find(i => i.sellerId === sellerId)?.sellerName || `Vendedor #${sellerId}`)}
                      </Text>
                      {isBlocked && (
                        <Text style={styles.blockedLabelSmall}>Este usuario no puede realizar operaciones</Text>
                      )}
                    </View>
                    {!isBlocked && (
                      <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} style={{ marginLeft: "auto" }} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Delivery address */}
            {order.deliveryAddress ? (
              <View style={styles.card}>
                <Text style={styles.sectionLabel}>Dirección de entrega</Text>
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
                  <Ionicons name="location-outline" size={18} color={COLORS.textSecondary} style={{ marginTop: 1 }} />
                  <Text style={{ color: COLORS.textPrimary, fontSize: 13, flex: 1 }}>{order.deliveryAddress}</Text>
                </View>
              </View>
            ) : null}

            {/* Products */}
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>Productos</Text>
              {order.items.map((item, index) => (
                <View key={index}>
                  <View style={styles.productRow}>
                    <View style={styles.productImage}>
                      {item.image ? (
                        <FadeInImage source={{ uri: item.image }} style={{ width: "100%", height: "100%", borderRadius: 8 }} />
                      ) : (
                        <Ionicons name="image-outline" size={28} color={COLORS.gray[400]} />
                      )}
                    </View>
                    <View style={styles.productInfo}>
                      <Text style={styles.productName} numberOfLines={1}>
                        {item.productName}
                      </Text>
                      <Text style={styles.productPrice}>
                        {formatPrice(item.unitPrice)}
                      </Text>
                      <Text style={styles.productQty}>
                        {item.quantity}{" "}
                        {item.quantity === 1 ? "unidad" : "unidades"}
                      </Text>
                    </View>
                  </View>
                  {index < order.items.length - 1 && (
                    <View style={styles.productDivider} />
                  )}
                </View>
              ))}
              <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.gray[100], gap: 4 }}>
                {(() => {
                  const subtotal = order.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
                  if (order.discountPercentage) {
                    const discount = (subtotal * order.discountPercentage) / 100;
                    const finalTotal = subtotal - discount;
                    return (
                      <>
                        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                          <Text style={{ color: COLORS.textSecondary, fontSize: 14 }}>Subtotal</Text>
                          <Text style={{ color: COLORS.textPrimary, fontSize: 14 }}>{formatPrice(subtotal)}</Text>
                        </View>
                        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                          <Text style={{ color: COLORS.success, fontSize: 14 }}>
                            Descuento ({order.discountPercentage}%)
                          </Text>
                          <Text style={{ color: COLORS.success, fontSize: 14 }}>-{formatPrice(discount)}</Text>
                        </View>
                        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
                          <Text style={{ color: COLORS.textPrimary, fontSize: 16, fontWeight: "700" }}>Total</Text>
                          <Text style={{ color: COLORS.primary, fontSize: 16, fontWeight: "700" }}>
                            {formatPrice(finalTotal)}
                          </Text>
                        </View>
                      </>
                    );
                  }
                  return (
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={{ color: COLORS.textPrimary, fontSize: 16, fontWeight: "700" }}>Total</Text>
                      <Text style={{ color: COLORS.primary, fontSize: 16, fontWeight: "700" }}>
                        {formatPrice(subtotal)}
                      </Text>
                    </View>
                  );
                })()}
              </View>
            </View>

            {/* Timeline */}
            <View style={styles.card}>
              <Text style={styles.sectionLabel}>Estado</Text>
              <View style={styles.timeline}>
                {timeline.map((entry, index) => {
                  const config = TIMELINE_CONFIG[entry.status];
                  const isLast = index === timeline.length - 1;
                  const isReached = entry.reached;
                  const isCurrent = entry.status === order.status;
                  
                  // Default color from config
                  let stepColor = isReached ? config.activeColor : COLORS.outline;
                  
                  // Special Case: PENDING_PAYMENT turns green if it's a past state (requirement)
                  if (entry.status === "PENDING_PAYMENT" && isReached && !isCurrent) {
                    stepColor = "#2e7820";
                  }

                  return (
                    <View key={entry.status} style={styles.timelineItem}>
                      {!isLast && (
                        <View
                          style={[
                            styles.timelineLine,
                            { backgroundColor: stepColor },
                          ]}
                        />
                      )}

                      <View
                        style={[
                          styles.timelineIcon,
                          { backgroundColor: stepColor },
                        ]}
                      >
                        <Ionicons
                          name={config.icon}
                          size={16}
                          color={isReached ? "#ffffff" : COLORS.textTertiary}
                        />
                      </View>

                      <View style={styles.timelineContent}>
                        <Text
                          style={[
                            styles.timelineLabel,
                            { color: COLORS.textPrimary } // Label always black (requirement)
                          ]}
                        >
                          {entry.label}
                        </Text>
                        <Text style={styles.timelineDate}>
                          {isReached ? (entry.date ?? "Completado") : "—"}
                        </Text>

                        {entry.trackingCode && (
                          <TouchableOpacity
                            style={styles.trackingBadge}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.trackingText}>
                              Código: {entry.trackingCode}
                            </Text>
                            <Ionicons
                              name="copy-outline"
                              size={13}
                              color={COLORS.primary}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Confirm delivery, Cancel or Pay button */}
          {(canConfirmDelivery || canCancel || canPay) && (
            <SafeAreaView edges={["bottom"]} style={styles.bottomBar}>
              {canConfirmDelivery && (
                <TouchableOpacity
                  style={styles.confirmButton}
                  activeOpacity={0.8}
                  onPress={() => setShowReceivedModal(true)}
                >
                  <Text style={styles.confirmButtonText}>Ya lo recibí</Text>
                </TouchableOpacity>
              )}
              {canCancel && (
                <TouchableOpacity
                  style={[styles.confirmButton, { backgroundColor: COLORS.error }]}
                  activeOpacity={0.8}
                  onPress={() => setShowCancelModal(true)}
                >
                  <Ionicons name="close-circle-outline" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={styles.confirmButtonText}>Cancelar orden</Text>
                </TouchableOpacity>
              )}
              {canPay && (
                <TouchableOpacity
                  style={[styles.confirmButton, { backgroundColor: COLORS.primary }]}
                  activeOpacity={0.8}
                  onPress={handlePay}
                >
                  <Ionicons name="wallet-outline" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={styles.confirmButtonText}>
                    {order.status === "PAYMENT_REJECTED" ? "Reintentar pago" : "Pagar ahora"}
                  </Text>
                </TouchableOpacity>
              )}
            </SafeAreaView>
          )}
        </>
      )}

      <Modal
        visible={showCancelModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCancelModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>¿Cancelar orden?</Text>
            <Text style={styles.modalSubtitle}>
              Esta acción no se puede deshacer.
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondaryButton}
                activeOpacity={0.8}
                onPress={() => setShowCancelModal(false)}
                disabled={isUpdating}
              >
                <Text style={styles.modalSecondaryButtonText}>No, volver</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalPrimaryButton, { backgroundColor: COLORS.error }]}
                activeOpacity={0.8}
                onPress={handleCancelOrder}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalPrimaryButtonText}>Sí, cancelar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showReceivedModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReceivedModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>¿Recibiste tu pedido?</Text>
            <Text style={styles.modalSubtitle}>
              Confirmá el recibo sólo si tenés el producto en tus manos
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondaryButton}
                activeOpacity={0.8}
                onPress={() => setShowReceivedModal(false)}
                disabled={isUpdating}
              >
                <Text style={styles.modalSecondaryButtonText}>Todavía no</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryButton}
                activeOpacity={0.8}
                onPress={handleConfirmDelivery}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.modalPrimaryButtonText}>Sí, lo recibí</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topSafeArea: {
    backgroundColor: COLORS.primary,
  },
  header: {
    backgroundColor: COLORS.primary,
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
  feedbackState: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingTop: 60,
  },
  feedbackText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  retryButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  card: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
  },
  orderNumber: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: "700",
  },
  participantRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  participantAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.warningLight,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.outline,
    overflow: "hidden",
  },
  participantAvatarText: {
    color: COLORS.primaryDarker,
    fontSize: 12,
    fontWeight: "700",
  },
  participantAvatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  participantRole: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: "500",
    textTransform: "uppercase",
  },
  participantName: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: "600",
  },
  participantNameBlocked: {
    color: COLORS.textSecondary,
  },
  participantAvatarBlocked: {
    backgroundColor: COLORS.gray[200],
    opacity: 0.8,
  },
  participantRowDisabled: {
    opacity: 0.9,
  },
  blockedLabelSmall: {
    fontSize: 11,
    color: COLORS.error,
    marginTop: 1,
    fontWeight: "500",
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 10,
  },
  productRow: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 8,
  },
  productImage: {
    width: 64,
    height: 64,
    backgroundColor: COLORS.gray[100],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.outline,
    alignItems: "center",
    justifyContent: "center",
  },
  productInfo: {
    flex: 1,
    gap: 2,
  },
  productName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "400",
  },
  productPrice: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  productQty: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  productDivider: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginVertical: 4,
  },
  timeline: {
    paddingLeft: 4,
    gap: 0,
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: 56,
    position: "relative",
  },
  timelineLine: {
    position: "absolute",
    left: 14,
    top: 30,
    bottom: -2,
    width: 2,
  },
  timelineIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  timelineContent: {
    flex: 1,
    marginLeft: 12,
    paddingBottom: 16,
  },
  timelineLabel: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "500",
  },
  timelineLabelCurrent: {
    color: COLORS.primary,
    fontWeight: "600",
  },
  timelineLabelPending: {
    color: COLORS.textTertiary,
  },
  timelineDate: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  trackingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: "flex-start",
    marginTop: 6,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  trackingText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "500",
  },
  bottomBar: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.outline,
  },
  confirmButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    flexDirection: "row",
  },
  confirmButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  modalCard: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 28,
  },
  modalSubtitle: {
    color: COLORS.textSecondary,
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
    borderColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.primaryContainer,
  },
  modalSecondaryButtonText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "500",
  },
  modalPrimaryButton: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
});

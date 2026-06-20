import { useCallback, useEffect, useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { useAppAlert } from "@context/AppAlertContext";
import { getInitials, getErrorMessage , formatPrice} from "@utils/index";
import { getOrderById, updateOrderStatus } from "@services/orders";
import { getProductById } from "@services/products";
import { getPublicProfile } from "@services/users";
import type { OrderApi, OrderApiStatus, PublicUserResponse } from "@/types";
import { NotificationBell, FadeInImage } from "@components/index";
import { AppColors, getStatusColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";

const makeSaleStatusConfig = (
  COLORS: AppColors
): Record<OrderApiStatus, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> => {
  const s = getStatusColors(COLORS);
  return {
    PENDING_PAYMENT: { label: "Pendiente de pago", color: s.warning.fg, icon: "cash-outline" },
    CONFIRMED: { label: "Confirmada", color: s.success.fg, icon: "checkmark-circle-outline" },
    IN_PREPARATION: { label: "En preparación", color: s.primary.fg, icon: "sync-circle" },
    SHIPPED: { label: "Enviada", color: s.info.fg, icon: "airplane-outline" },
    DELIVERED: { label: "Entregada", color: s.success.fg, icon: "checkmark-done-circle-outline" },
    CANCELLED: { label: "Cancelada", color: s.error.fg, icon: "ban-outline" },
    PAYMENT_REJECTED: { label: "Pago rechazado", color: s.error.fg, icon: "close-circle-outline" },
    REFUND_IN_PROGRESS: { label: "Reembolso en proceso", color: s.neutral.fg, icon: "time-outline" },
    REFUND_PROCESSED: { label: "Reembolsado", color: s.neutral.fg, icon: "checkmark-done-outline" },
  };
};

export const SaleDetailScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const SALE_STATUS_CONFIG = makeSaleStatusConfig(COLORS);
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<OrderApi | null>(null);
  const [buyerProfile, setBuyerProfile] = useState<PublicUserResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [skipTracking, setSkipTracking] = useState(false);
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
      
      const updatedItems = await Promise.all(
        data.items.map(async (item) => {
          try {
            const productInfo = await getProductById(item.productId);
            return { ...item, image: productInfo.images[0] || null };
          } catch {
            return { ...item, image: null };
          }
        })
      );

      setOrder({ ...data, items: updatedItems });

      // Fetch buyer profile
      try {
        const profile = await getPublicProfile(data.buyerId);
        setBuyerProfile(profile);
      } catch (e) {
        console.warn("[SaleDetail] Could not fetch buyer profile:", e);
      }
    } catch (err) {
      setError(
        getErrorMessage(err, "Hubo un problema al cargar los detalles de la venta. Intentá de nuevo.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const canStartShipment = skipTracking || trackingCode.trim().length > 0;

  const handleUpdateStatus = async (newStatus: OrderApiStatus, code?: string) => {
    if (!order || !userId) return;
    setIsUpdating(true);
    try {
      await updateOrderStatus(order.id, {
        status: newStatus,
        trackingCode: code,
        userId,
      });
      setShowCancelModal(false);
      await loadOrder();
    } catch (err) {
      showAlert({
        type: "error",
        title: "No se pudo actualizar",
        message: getErrorMessage(err, "No se pudo actualizar el estado. Por favor, intentá de nuevo."),
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancelOrder = () => handleUpdateStatus("CANCELLED");

  const canCancel = order?.status === "CONFIRMED" || order?.status === "IN_PREPARATION";

  // CA 2: total parcial — solo los items del vendedor logueado.
  // Fallback: if backend omits sellerId in order items, show all items
  // (screen is only reachable from seller's own sales list).
  const getSellerItems = () => {
    if (!order) return [];
    const filtered = order.items.filter(
      (item) => item.sellerId != null && Number(item.sellerId) === Number(userId)
    );
    // If no items matched, backend didn't return sellerId — show all items
    return filtered.length > 0 ? filtered : order.items;
  };

  const getTotal = () =>
    getSellerItems().reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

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
          <Text style={styles.headerTitle}>Detalle de venta</Text>
          <NotificationBell color="#fef3c7" />
        </View>
      </SafeAreaView>

      {isLoading ? (
        <View style={styles.feedbackState}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.feedbackText}>Cargando venta...</Text>
        </View>
      ) : error || !order ? (
        <View style={styles.feedbackState}>
          <Text style={styles.feedbackText}>{error ?? "Venta no encontrada"}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadOrder}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Order number + Cancel button */}
          <View style={[styles.card, { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}>
            <Text style={styles.orderNumber}>
              Orden #{order.id}
            </Text>
            {canCancel && (
              <TouchableOpacity
                style={styles.smallCancelButton}
                onPress={() => setShowCancelModal(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="close-circle-outline" size={16} color={COLORS.error} />
                <Text style={styles.smallCancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Products - only this seller's items (CA 2: items parciales) */}
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Mis productos en esta orden</Text>
            {(() => {
              const sellerItems = getSellerItems();
              if (sellerItems.length === 0) {
                return (
                  <Text style={{ color: COLORS.textSecondary, fontSize: 13, marginBottom: 8 }}>
                    No se encontraron productos.
                  </Text>
                );
              }
              return sellerItems.map((item, index) => (
                <View key={`item-${item.productId}-${index}`}>
                  <View style={styles.productRow}>
                    <View style={styles.productImage}>
                      {item.image ? (
                        <FadeInImage source={{ uri: item.image }} style={{ width: "100%", height: "100%", borderRadius: 8 }} />
                      ) : (
                        <Ionicons name="image-outline" size={28} color={COLORS.gray[400]} />
                      )}
                    </View>
                    <View style={styles.productInfo}>
                      <Text style={styles.productName}>
                        {item.productName}
                      </Text>
                      <Text style={styles.productPrice}>
                        {formatPrice(item.unitPrice)}
                      </Text>
                      <Text style={styles.productQty}>
                        {item.quantity} {item.quantity === 1 ? "unidad" : "unidades"}
                      </Text>
                    </View>
                  </View>
                  {index < sellerItems.length - 1 && (
                    <View style={styles.productDivider} />
                  )}
                </View>
              ));
            })()}

            <Text style={styles.totalText}>
              Total parcial: {formatPrice(getTotal())}
            </Text>
          </View>

          {/* Buyer */}
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Comprador</Text>
            <TouchableOpacity 
              style={[styles.infoRow, buyerProfile?.is_blocked && styles.infoRowDisabled]}
              onPress={() => !buyerProfile?.is_blocked && router.push(`/user/${order.buyerId}`)}
              disabled={buyerProfile?.is_blocked}
            >
              <View style={[styles.buyerAvatar, buyerProfile?.is_blocked && styles.buyerAvatarBlocked]}>
                {buyerProfile?.profile_picture_url ? (
                  <FadeInImage source={{ uri: buyerProfile.profile_picture_url }} style={styles.buyerAvatarImage} />
                ) : (
                  <Text style={styles.buyerAvatarText}>
                    {getInitials(buyerProfile?.is_blocked ? "Usuario Bloqueado" : (buyerProfile?.name || order.buyerName))}
                  </Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.infoText, buyerProfile?.is_blocked && styles.infoTextBlocked]}>
                  {buyerProfile?.is_blocked ? "Usuario bloqueado" : (buyerProfile?.name || order.buyerName)}
                </Text>
                {buyerProfile?.is_blocked && (
                  <Text style={styles.blockedLabelSmall}>Este usuario no puede realizar operaciones</Text>
                )}
              </View>
              {!buyerProfile?.is_blocked && (
                <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} />
              )}
            </TouchableOpacity>
          </View>

          {/* Delivery address */}
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Dirección de entrega</Text>
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={24} color={COLORS.textSecondary} />
              <Text style={styles.infoText}>{order.deliveryAddress}</Text>
            </View>
          </View>

          {/* Status */}
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Estado</Text>
            <View style={styles.infoRow}>
              <View style={styles.statusIcon}>
                <Ionicons
                  name={SALE_STATUS_CONFIG[order.status].icon}
                  size={28}
                  color={SALE_STATUS_CONFIG[order.status].color}
                />
              </View>
              <Text style={[styles.statusText, { color: SALE_STATUS_CONFIG[order.status].color }]}>
                {SALE_STATUS_CONFIG[order.status].label}
              </Text>
            </View>
          </View>

          {/* Seller actions based on status */}
          {order.status === "PENDING_PAYMENT" && (
            <View style={styles.card}>
              <TouchableOpacity
                style={[styles.shipButton, !isUpdating && styles.shipButtonActive]}
                activeOpacity={0.8}
                disabled={isUpdating}
                onPress={() => handleUpdateStatus("CONFIRMED")}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={[styles.shipButtonText, styles.shipButtonTextActive]}>
                    Confirmar orden
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {order.status === "CONFIRMED" && (
            <View style={styles.card}>
              <TouchableOpacity
                style={[styles.shipButton, !isUpdating && styles.shipButtonActive]}
                activeOpacity={0.8}
                disabled={isUpdating}
                onPress={() => handleUpdateStatus("IN_PREPARATION")}
              >
                {isUpdating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={[styles.shipButtonText, styles.shipButtonTextActive]}>
                    Comenzar preparación
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}

          {order.status === "IN_PREPARATION" && (
            <View style={styles.card}>
              <View style={styles.actionRow}>
                <TextInput
                  style={[
                    styles.trackingInput,
                    skipTracking && styles.trackingInputDisabled,
                  ]}
                  placeholder="Código de seguimiento"
                  placeholderTextColor={COLORS.textTertiary}
                  value={trackingCode}
                  onChangeText={setTrackingCode}
                  editable={!skipTracking}
                />
                <TouchableOpacity
                  style={[
                    styles.shipButton,
                    (canStartShipment && !isUpdating) && styles.shipButtonActive,
                  ]}
                  activeOpacity={0.8}
                  disabled={!canStartShipment || isUpdating}
                  onPress={() =>
                    handleUpdateStatus(
                      "SHIPPED",
                      skipTracking ? undefined : trackingCode.trim()
                    )
                  }
                >
                  {isUpdating ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text
                      style={[
                        styles.shipButtonText,
                        canStartShipment && styles.shipButtonTextActive,
                      ]}
                    >
                      Comenzar envío
                    </Text>
                  )}
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.checkboxRow}
                activeOpacity={0.7}
                onPress={() => setSkipTracking(!skipTracking)}
              >
                <View
                  style={[
                    styles.checkbox,
                    skipTracking && styles.checkboxChecked,
                  ]}
                >
                  {skipTracking && (
                    <Ionicons name="checkmark" size={14} color="#ffffff" />
                  )}
                </View>
                <Text style={styles.checkboxLabel}>
                  No ingresar código de seguimiento
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {order.status === "SHIPPED" && (
            <View style={styles.card}>
              {order.trackingCode ? (
                <View style={styles.infoRow}>
                  <Ionicons name="barcode-outline" size={22} color={COLORS.info} />
                  <Text style={styles.infoText}>
                    Código de seguimiento: <Text style={{ fontWeight: "700" }}>{order.trackingCode}</Text>
                  </Text>
                </View>
              ) : null}
              <View style={[styles.infoRow, order.trackingCode ? { marginTop: 10 } : null]}>
                <Ionicons name="time-outline" size={22} color={COLORS.info} />
                <Text style={styles.infoText}>Esperando confirmación de entrega del comprador</Text>
              </View>
            </View>
          )}
        </ScrollView>
      )}

      {/* Cancel Modal */}
      <Modal
        visible={showCancelModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCancelModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>¿Cancelar venta?</Text>
            <Text style={styles.modalSubtitle}>
              Esta acción no se puede deshacer y notificará al comprador.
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
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 10,
  },
  productRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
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
  totalText: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: "700",
  },
  buyerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.warningLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  buyerAvatarText: {
    color: COLORS.primaryDarker,
    fontSize: 12,
    fontWeight: "700",
  },
  buyerAvatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  infoText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "400",
    flex: 1,
  },
  infoTextBlocked: {
    color: COLORS.textSecondary,
  },
  buyerAvatarBlocked: {
    backgroundColor: COLORS.gray[200],
    opacity: 0.8,
  },
  infoRowDisabled: {
    opacity: 0.9,
  },
  blockedLabelSmall: {
    fontSize: 11,
    color: COLORS.error,
    marginTop: 1,
    fontWeight: "500",
  },
  statusIcon: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  statusText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  trackingInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surface,
  },
  trackingInputDisabled: {
    backgroundColor: COLORS.gray[100],
    color: COLORS.textTertiary,
  },
  shipButton: {
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  shipButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  shipButtonText: {
    color: COLORS.gray[400],
    fontSize: 13,
    fontWeight: "600",
  },
  shipButtonTextActive: {
    color: "#ffffff",
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1.5,
    borderColor: COLORS.outline,
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkboxLabel: {
    color: COLORS.textPrimary,
    fontSize: 13,
  },
  smallCancelButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.errorLight,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: COLORS.errorLighter,
  },
  smallCancelButtonText: {
    color: COLORS.error,
    fontSize: 12,
    fontWeight: "600",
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

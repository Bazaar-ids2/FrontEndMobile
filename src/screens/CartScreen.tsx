import { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useCart } from "@context/CartContext";
import { useAppAlert } from "@context/AppAlertContext";
import Animated, { FadeInDown, FadeOutRight, LinearTransition } from "react-native-reanimated";
import {
  NotificationBell,
  Button,
  Card,
  Badge,
  EmptyState,
  AnimatedCount,
  FadeInImage,
  BackButton
} from "@components/index";
import { getErrorMessage , formatPrice} from "@utils/index";
import { haptics } from "@utils/haptics";
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { SPACING } from "@constants/spacing";

export const CartScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    items,
    isLoading,
    error,
    itemCount,
    totalPrice,
    loadCart,
    removeItem,
    updateItemQuantity,
  } = useCart();

  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
  const { showAlert } = useAppAlert();

  useFocusEffect(
    useCallback(() => {
      loadCart();
    }, [loadCart])
  );

  const handleUpdateQuantity = async (productId: number, newQuantity: number) => {
    haptics.selection();
    setUpdatingItemId(productId);
    try {
      await updateItemQuantity(productId, newQuantity);
    } catch (err) {
      showAlert({ type: "error", title: "No se pudo actualizar", message: getErrorMessage(err, "No se pudo actualizar la cantidad. Intentá de nuevo.") });
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleRemoveItem = async (productId: number) => {
    haptics.medium();
    setUpdatingItemId(productId);
    try {
      await removeItem(productId);
    } catch (err) {
      showAlert({ type: "error", title: "No se pudo eliminar", message: getErrorMessage(err, "No se pudo eliminar el producto. Intentá de nuevo.") });
    } finally {
      setUpdatingItemId(null);
    }
  };

  const availableItems = items.filter((item) => item.stock > 0);
  const hasUnavailable = items.some((item) => item.stock === 0);

  const handleCheckout = () => {
    if (hasUnavailable) return;
    if (availableItems.length === 0) return;
    router.push("/checkout");
  };

  return (
    <View style={[styles.container, { backgroundColor: COLORS.background }]}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={[styles.topSafeArea, { backgroundColor: COLORS.primary }]}>
        <View style={[styles.header, { backgroundColor: COLORS.primary }]}>
          <BackButton />
          <Text style={styles.headerTitle}>Mi carrito ({itemCount})</Text>
          <NotificationBell color="#fef3c7" />
        </View>
      </SafeAreaView>

      {isLoading && items.length === 0 ? (
        <EmptyState icon="hourglass-outline" title="Cargando carrito..." />
      ) : error && items.length === 0 ? (
        <EmptyState icon="alert-circle-outline" title="Error al cargar" description={error} action={{ label: "Reintentar", onPress: loadCart }} />
      ) : items.length === 0 ? (
        <EmptyState icon="cart-outline" title="Tu carrito está vacío" description="Explora productos para empezar a comprar" action={{ label: "Explorar", onPress: () => router.push("/(tabs)") }} />
      ) : (
        <>
          <ScrollView
            style={[styles.scroll, { backgroundColor: COLORS.background }]}
            contentContainerStyle={[styles.scrollContent, { backgroundColor: COLORS.background }]}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.itemsListModern}>
              {items.map((item, index) => {
                const isUnavailable = item.stock === 0;
                const isUpdating = updatingItemId === item.productId;
                return (
                  <Animated.View
                    key={item.productId}
                    entering={FadeInDown.delay(index * 50).duration(300)}
                    exiting={FadeOutRight.duration(220)}
                    layout={LinearTransition.springify().damping(18).stiffness(180)}
                  >
                    <Card style={[styles.cardItem, isUnavailable && styles.cardItemUnavailable]}>
                      <View style={styles.cardRow}>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() => router.push({ pathname: "/product/[id]", params: { id: String(item.productId) } })}
                        >
                          <View style={[styles.cardImageWrapper, isUnavailable && styles.itemImageUnavailable]}>
                            {item.image ? (
                              <FadeInImage source={{ uri: item.image }} style={styles.cardImage} />
                            ) : (
                              <Ionicons name="image-outline" size={28} color={COLORS.gray[300]} />
                            )}
                          </View>
                        </TouchableOpacity>

                        <View style={styles.cardContent}>
                          <Text style={styles.cardTitle} numberOfLines={2}>{item.name}</Text>
                          <Text style={styles.cardSubtitle} numberOfLines={1}>
                            {item.sellerName ?? `Vendedor #${item.sellerId}`}
                          </Text>
                          {isUnavailable ? (
                            <Badge label="No disponible" variant="error" />
                          ) : (
                            <Text style={styles.cardPrice}>{formatPrice(item.price)}</Text>
                          )}

                          <View style={styles.cardActionsRow}>
                            {!isUnavailable && (
                              <View style={[styles.quantityPill, isUpdating && styles.quantityPillUpdating]}>
                                <TouchableOpacity disabled={item.quantity <= 1 || isUpdating} onPress={() => handleUpdateQuantity(item.productId, item.quantity - 1)} accessibilityLabel="Disminuir cantidad">
                                  <Ionicons name="remove-outline" size={18} color={item.quantity <= 1 || isUpdating ? COLORS.gray[300] : COLORS.textSecondary} />
                                </TouchableOpacity>

                                {/* Always mounted so the spring "pop" plays on every quantity change
                                    (swapping it for a spinner used to kill the animation). */}
                                <View style={styles.quantityCenter}>
                                  <AnimatedCount value={item.quantity} style={styles.quantityNumber} />
                                </View>

                                <TouchableOpacity disabled={item.quantity >= item.stock || isUpdating} onPress={() => handleUpdateQuantity(item.productId, item.quantity + 1)} accessibilityLabel="Aumentar cantidad">
                                  <Ionicons name="add-outline" size={18} color={item.quantity >= item.stock || isUpdating ? COLORS.gray[300] : COLORS.textSecondary} />
                                </TouchableOpacity>
                              </View>
                            )}

                            <TouchableOpacity onPress={() => handleRemoveItem(item.productId)} disabled={isUpdating} style={styles.removeButton} accessibilityLabel="Eliminar producto">
                              <Ionicons name="trash-outline" size={18} color={isUpdating ? COLORS.gray[300] : COLORS.gray[500]} />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </Card>
                  </Animated.View>
                );
              })}
            </View>
          </ScrollView>

          {/* Sticky footer summary */}
          <View style={[styles.footerContainer, { paddingBottom: insets.bottom + SPACING[3] }]}>
            <View style={styles.footerSummary}>
              <View>
                <Text style={styles.footerLabel}>Total</Text>
                <AnimatedCount value={formatPrice(totalPrice)} style={styles.footerAmount} />
                <Text style={styles.footerSub}>Productos ({itemCount})</Text>
              </View>

              <Button text="Continuar" onPress={handleCheckout} disabled={hasUnavailable} variant="solid" color="primary" size="md" />
            </View>
          </View>
        </>
      )}
    </View>
  );
}
 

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
  headerTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyTitle: {
    color: COLORS.textSecondary,
    fontSize: 16,
    fontWeight: "500",
    textAlign: "center",
    paddingHorizontal: 24,
  },
  exploreButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 28,
    paddingVertical: 14,
    marginTop: 8,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  exploreButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },
  itemsList: {
    paddingTop: 18,
  },
  itemRow: {
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingBottom: 12,
    gap: 12,
  },
  itemRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
    marginBottom: 12,
  },
  itemImage: {
    width: 76,
    height: 76,
    backgroundColor: COLORS.gray[100],
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  /* Modern styles */
  itemsListModern: {
    paddingTop: SPACING[4],
    paddingHorizontal: SPACING[4],
    gap: SPACING[3],
  },
  cardItem: {
    marginBottom: SPACING[3],
    padding: SPACING[3],
    borderRadius: 14,
    backgroundColor: COLORS.surface || "#ffffff",
  },
  cardItemUnavailable: {
    opacity: 0.6,
  },
  cardRow: {
    flexDirection: "row",
    gap: SPACING[3],
    alignItems: "center",
  },
  cardImageWrapper: {
    width: 96,
    height: 96,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: COLORS.gray[50] || "#f9f9f9",
    alignItems: "center",
    justifyContent: "center",
  },
  cardImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  cardContent: {
    flex: 1,
    justifyContent: "space-between",
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: SPACING[2],
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    flex: 1,
  },
  sellerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  cardSubtitle: {
    color: COLORS.gray[500] || "#78716c",
    fontSize: 12,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.gray[50] || "#f9f9f9",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  metaChipText: {
    color: COLORS.gray[600] || "#6b7280",
    fontSize: 11,
    fontWeight: "600",
  },
  stockPill: {
    backgroundColor: "#ecfdf5",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  stockPillText: {
    color: "#047857",
    fontSize: 11,
    fontWeight: "700",
  },
  cardPrice: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 6,
  },
  cardActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING[3],
  },
  quantityPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.gray[50] || "#f9f9f9",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 12,
  },
  quantityPillUpdating: {
    opacity: 0.6,
  },
  quantityCenter: {
    minWidth: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  quantityNumber: {
    color: COLORS.textPrimary,
    fontWeight: "700",
    fontSize: 13,
  },
  removeButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginLeft: SPACING[2],
  },
  footerContainer: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING[4],
    paddingTop: SPACING[3],
    paddingBottom: SPACING[3] + 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  footerSummary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  footerLabel: {
    color: COLORS.gray[600] || "#6b7280",
    fontSize: 12,
  },
  footerAmount: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: "800",
  },
  footerSub: {
    color: COLORS.gray[500] || "#9ca3af",
    fontSize: 12,
  },
  itemImageInner: {
    width: "100%",
    height: "100%",
    borderRadius: 12,
  },
  itemInfo: {
    flex: 1,
    justifyContent: "space-between",
  },
  itemName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "400",
  },
  itemPrice: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "600",
    marginTop: 2,
  },
  itemActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  quantitySelector: {
    backgroundColor: COLORS.gray[100],
    borderWidth: 1,
    borderColor: COLORS.outline,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    height: 32,
    paddingHorizontal: 10,
  },
  quantityDivider: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.outline,
    paddingHorizontal: 14,
    marginHorizontal: 8,
    height: 17,
    justifyContent: "center",
    alignItems: "center",
  },
  quantityText: {
    color: "#000000",
    fontSize: 13,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.gray[200],
  },
  summary: {
    paddingHorizontal: 14,
    paddingTop: 16,
  },
  summaryTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  summaryLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: "400",
  },
  summaryValue: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "400",
  },
  summaryRowTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 24,
  },
  totalLabel: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "700",
  },
  totalValue: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.gray[200],
    marginTop: 7,
  },
  itemRowUnavailable: {
    opacity: 0.5,
  },
  itemImageUnavailable: {
    opacity: 0.5,
  },
  itemNameUnavailable: {
    color: COLORS.textTertiary,
  },
  unavailableText: {
    color: "#b91c1c",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
  },
  unavailableWarning: {
    color: "#b91c1c",
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
  },
  checkoutButtonDisabled: {
    opacity: 0.5,
  },
  checkoutButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  checkoutButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});

import { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useFocusEffect } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCart } from "@context/CartContext";
import { useAppAlert } from "@context/AppAlertContext";
import Animated, { FadeInDown } from "react-native-reanimated";
import { AnimatedPressable } from "@components/AnimatedPressable";
import { getErrorMessage } from "@utils/index";

export const CartScreen = () => {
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
    setUpdatingItemId(productId);
    try {
      await updateItemQuantity(productId, newQuantity);
    } catch (err) {
      showAlert({
        type: "error",
        title: "No se pudo actualizar",
        message: getErrorMessage(err, "No se pudo actualizar la cantidad. Intentá de nuevo."),
      });
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleRemoveItem = async (productId: number) => {
    setUpdatingItemId(productId);
    try {
      await removeItem(productId);
    } catch (err) {
      showAlert({
        type: "error",
        title: "No se pudo eliminar",
        message: getErrorMessage(err, "No se pudo eliminar el producto. Intentá de nuevo."),
      });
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
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mi carrito ({itemCount})</Text>
          <TouchableOpacity onPress={() => router.push("/notifications")}>
            <Ionicons name="notifications-outline" size={22} color="#fef3c7" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {isLoading && items.length === 0 ? (
        <View style={styles.emptyState}>
          <ActivityIndicator size="small" color="#c2410c" />
          <Text style={styles.emptyTitle}>Cargando carrito...</Text>
        </View>
      ) : error && items.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="alert-circle-outline" size={64} color="#d6d3d1" />
          <Text style={styles.emptyTitle}>{error}</Text>
          <TouchableOpacity style={styles.exploreButton} onPress={loadCart}>
            <Text style={styles.exploreButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="cart-outline" size={64} color="#d6d3d1" />
          <Text style={styles.emptyTitle}>Tu carrito está vacío</Text>
          <TouchableOpacity
            style={styles.exploreButton}
            onPress={() => router.push("/(tabs)")}
          >
            <Text style={styles.exploreButtonText}>Explorar productos</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Items */}
          <View style={styles.itemsList}>
            {items.map((item, index) => {
              const isUnavailable = item.stock === 0;
              const isUpdating = updatingItemId === item.productId;
              return (
                <Animated.View
                  key={item.productId}
                  entering={FadeInDown.delay(index * 60).duration(350)}
                  style={[
                    styles.itemRow,
                    index < items.length - 1 && styles.itemRowBorder,
                    isUnavailable && styles.itemRowUnavailable,
                  ]}
                >
                  {/* Imagen clickable */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() =>
                      router.push({
                        pathname: "/product/[id]",
                        params: { id: String(item.productId) },
                      })
                    }
                  >
                    <View
                      style={[
                        styles.itemImage,
                        isUnavailable && styles.itemImageUnavailable,
                      ]}
                    >
                      {item.image ? (
                        <Image
                          source={{ uri: item.image }}
                          style={styles.itemImageInner}
                        />
                      ) : (
                        <Ionicons name="image-outline" size={28} color="#d6d3d1" />
                      )}
                    </View>
                  </TouchableOpacity>

                  {/* Info */}
                  <View style={styles.itemInfo}>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() =>
                        router.push({
                          pathname: "/product/[id]",
                          params: { id: String(item.productId) },
                        })
                      }
                    >
                      <Text
                        style={[
                          styles.itemName,
                          isUnavailable && styles.itemNameUnavailable,
                        ]}
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>
                      {isUnavailable ? (
                        <Text style={styles.unavailableText}>No disponible</Text>
                      ) : (
                        <Text style={styles.itemPrice}>
                          ${item.price.toLocaleString("es-AR")}
                        </Text>
                      )}
                    </TouchableOpacity>

                    {/* Quantity + Delete row */}
                    <View style={styles.itemActions}>
                      {!isUnavailable ? (
                        <View style={styles.quantitySelector}>
                          <TouchableOpacity
                            onPress={() =>
                              handleUpdateQuantity(
                                item.productId,
                                item.quantity - 1
                              )
                            }
                            disabled={item.quantity <= 1 || isUpdating}
                          >
                            <Ionicons
                              name="remove-outline"
                              size={14}
                              color={
                                item.quantity <= 1 || isUpdating
                                  ? "#d6d3d1"
                                  : "#1c1917"
                              }
                            />
                          </TouchableOpacity>

                          <View style={styles.quantityDivider}>
                            {isUpdating ? (
                              <ActivityIndicator size={10} color="#c2410c" />
                            ) : (
                              <Text style={styles.quantityText}>
                                {item.quantity}
                              </Text>
                            )}
                          </View>

                          <TouchableOpacity
                            onPress={() =>
                              handleUpdateQuantity(
                                item.productId,
                                item.quantity + 1
                              )
                            }
                            disabled={item.quantity >= item.stock || isUpdating}
                          >
                            <Ionicons
                              name="add-outline"
                              size={14}
                              color={
                                item.quantity >= item.stock || isUpdating
                                  ? "#d6d3d1"
                                  : "#1c1917"
                              }
                            />
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <View />
                      )}

                      <TouchableOpacity
                        onPress={() => handleRemoveItem(item.productId)}
                        disabled={isUpdating}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={20}
                          color={isUpdating ? "#d6d3d1" : "#78716c"}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </Animated.View>
              );
            })}
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Order summary */}
          <View style={styles.summary}>
            <Text style={styles.summaryTitle}>Resumen del pedido</Text>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>
                Productos ({itemCount})
              </Text>
              <Text style={styles.summaryValue}>
                ${totalPrice.toLocaleString("es-AR")}
              </Text>
            </View>

            <View style={styles.summaryRowTotal}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>
                ${totalPrice.toLocaleString("es-AR")}
              </Text>
            </View>

            <View style={styles.summaryDivider} />

            {hasUnavailable && (
              <Text style={styles.unavailableWarning}>
                Eliminá los productos no disponibles para continuar
              </Text>
            )}

            <AnimatedPressable
              style={[
                styles.checkoutButton,
                hasUnavailable && styles.checkoutButtonDisabled,
              ]}
              onPress={handleCheckout}
              disabled={hasUnavailable}
            >
              <Text style={styles.checkoutButtonText}>Continuar compra</Text>
            </AnimatedPressable>
          </View>
        </ScrollView>
      )}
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
  headerTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyTitle: {
    color: "#78716c",
    fontSize: 16,
    fontWeight: "500",
    textAlign: "center",
    paddingHorizontal: 24,
  },
  exploreButton: {
    backgroundColor: "#c2410c",
    borderRadius: 12,
    paddingHorizontal: 28,
    paddingVertical: 14,
    marginTop: 8,
    shadowColor: "#c2410c",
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
    paddingBottom: 30,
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
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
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
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "400",
  },
  itemPrice: {
    color: "#1c1917",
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
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    height: 32,
    paddingHorizontal: 10,
  },
  quantityDivider: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#e7e5e4",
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
    backgroundColor: "#d9d9d9",
  },
  summary: {
    paddingHorizontal: 14,
    paddingTop: 16,
  },
  summaryTitle: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "600",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  summaryLabel: {
    color: "#78716c",
    fontSize: 13,
    fontWeight: "400",
  },
  summaryValue: {
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "400",
  },
  summaryRowTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 24,
  },
  totalLabel: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "700",
  },
  totalValue: {
    color: "#1c1917",
    fontSize: 18,
    fontWeight: "700",
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "#e7e5e4",
    marginTop: 7,
  },
  itemRowUnavailable: {
    opacity: 0.5,
  },
  itemImageUnavailable: {
    opacity: 0.5,
  },
  itemNameUnavailable: {
    color: "#a8a29e",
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
    backgroundColor: "#c2410c",
    borderRadius: 12,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    shadowColor: "#c2410c",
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

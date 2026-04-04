import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

// TODO: reemplazar con datos del contexto/API de carrito
const MOCK_CART_ITEMS = [
  {
    id: "1",
    name: "AirPods Pro 3ra Gen",
    price: 260999,
    quantity: 1,
    stock: 15,
    image: null,
  },
  {
    id: "2",
    name: "Anteojos De Lectura B+d Smart...",
    price: 49900,
    quantity: 2,
    stock: 10,
    image: null,
  },
];

type CartItem = (typeof MOCK_CART_ITEMS)[number];

export const CartScreen = () => {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>(MOCK_CART_ITEMS);

  const updateQuantity = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const newQty = Math.max(1, Math.min(item.stock, item.quantity + delta));
        return { ...item, quantity: newQty };
      })
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const availableItems = items.filter((item) => item.stock > 0);
  const hasUnavailable = items.some((item) => item.stock === 0);
  const totalItems = availableItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = availableItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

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
          <Text style={styles.headerTitle}>Mi carrito ({totalItems})</Text>
          <TouchableOpacity onPress={() => router.push("/notifications")}>
            <Ionicons name="notifications-outline" size={22} color="#fef3c7" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {items.length === 0 ? (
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
              return (
                <View
                  key={item.id}
                  style={[
                    styles.itemRow,
                    index < items.length - 1 && styles.itemRowBorder,
                    isUnavailable && styles.itemRowUnavailable,
                  ]}
                >
                  {/* Imagen */}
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

                  {/* Info */}
                  <View style={styles.itemInfo}>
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

                    {/* Quantity + Delete row */}
                    <View style={styles.itemActions}>
                      {!isUnavailable ? (
                        <View style={styles.quantitySelector}>
                          <TouchableOpacity
                            onPress={() => updateQuantity(item.id, -1)}
                            disabled={item.quantity <= 1}
                          >
                            <Ionicons
                              name="remove-outline"
                              size={14}
                              color={item.quantity <= 1 ? "#d6d3d1" : "#1c1917"}
                            />
                          </TouchableOpacity>

                          <View style={styles.quantityDivider}>
                            <Text style={styles.quantityText}>
                              {item.quantity}
                            </Text>
                          </View>

                          <TouchableOpacity
                            onPress={() => updateQuantity(item.id, 1)}
                            disabled={item.quantity >= item.stock}
                          >
                            <Ionicons
                              name="add-outline"
                              size={14}
                              color={
                                item.quantity >= item.stock
                                  ? "#d6d3d1"
                                  : "#1c1917"
                              }
                            />
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <View />
                      )}

                      <TouchableOpacity onPress={() => removeItem(item.id)}>
                        <Ionicons
                          name="trash-outline"
                          size={20}
                          color="#78716c"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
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
                Productos ({totalItems})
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

            <TouchableOpacity
              style={[
                styles.checkoutButton,
                hasUnavailable && styles.checkoutButtonDisabled,
              ]}
              activeOpacity={0.8}
              onPress={handleCheckout}
              disabled={hasUnavailable}
            >
              <Text style={styles.checkoutButtonText}>Continuar compra</Text>
            </TouchableOpacity>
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
  },
  exploreButton: {
    backgroundColor: "#c2410c",
    borderRadius: 6,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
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
    width: 72,
    height: 72,
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  itemImageInner: {
    width: "100%",
    height: "100%",
    borderRadius: 6,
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
    borderRadius: 4,
    flexDirection: "row",
    alignItems: "center",
    height: 30,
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
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  checkoutButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});

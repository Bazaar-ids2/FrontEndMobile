import { useEffect, useState, useCallback } from "react";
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
import { useCart } from "@context/CartContext";
import { getWishlist, removeFromWishlist } from "@services/wishlist";
import { getProductById } from "@services/products";
import { getErrorMessage } from "@utils/index";
import { WishlistItemApi } from "@/types";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Badge } from "@components/Badge";
import { EmptyState } from "@components/EmptyState";
import { ScreenLoader } from "@components/ScreenLoader";
import Animated, { FadeInDown } from "react-native-reanimated";
import { COLORS } from "@constants/colors";
import { SPACING } from "@constants/spacing";
import { TEXT_STYLES } from "@constants/typography";

interface WishlistItem {
  id: string;
  productId: number;
  name: string;
  price: number;
  inStock: boolean;
  image: string | null;
  sellerName?: string;
  category?: string;
  description?: string;
}

export const WishlistScreen = () => {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const { showAlert } = useAppAlert();

  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchWishlist = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await getWishlist();
      const mappedData: WishlistItem[] = await Promise.all(
        data.map(async (item: WishlistItemApi) => {
          try {
            const product = await getProductById(item.productId);
            return {
              id: String(item.id),
              productId: item.productId,
              name: item.name || product.name || "Producto sin nombre",
              price: item.price || product.price || 0,
              inStock: item.inStock ?? product.stock > 0,
              image: item.image || product.images[0] || null,
              sellerName: product.seller.name,
              category: product.category,
              description: product.description,
            };
          } catch {
            return {
              id: String(item.id),
              productId: item.productId,
              name: item.name || "Producto sin nombre",
              price: item.price || 0,
              inStock: item.inStock ?? true,
              image: item.image || null,
            };
          }
        })
      );
      setWishlist(mappedData);
    } catch (err) {
      console.error("Error fetching wishlist:", err);
      showAlert({
        type: "error",
        title: "No se pudo cargar",
        message: getErrorMessage(err, "No se pudo cargar tu lista de deseos. Intentá de nuevo."),
      });
    } finally {
      setIsLoading(false);
    }
  }, [showAlert]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchWishlist();
    } else {
      setIsLoading(false);
    }
  }, [isAuthenticated, fetchWishlist]);

  const handleRemoveFromWishlist = async (productId: number) => {
    try {
      await removeFromWishlist(productId);
      setWishlist((prev) => prev.filter((item) => item.productId !== productId));
    } catch (err) {
      showAlert({
        type: "error",
        title: "Error",
        message: "No se pudo quitar de la wishlist",
      });
    }
  };

  const handleAddToCart = async (item: WishlistItem) => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    try {
      await addItem(item.productId, 1);
      showAlert({
        type: "success",
        title: "Agregado al carrito",
        message: item.name ? `${item.name} se agregó al carrito` : "El producto se agregó al carrito",
        buttons: [
          { text: "Seguir viendo", style: "cancel" },
          { text: "Ir al carrito", onPress: () => router.push("/(tabs)/cart") },
        ],
      });
    } catch (err) {
      showAlert({
        type: "error",
        title: "No se pudo agregar",
        message: getErrorMessage(err, "No se pudo agregar al carrito. Intentá de nuevo."),
      });
    }
  };

  const renderItem = ({ item }: { item: WishlistItem }) => (
    <Animated.View entering={FadeInDown.duration(250)}>
      <TouchableOpacity
        style={[styles.card, !item.inStock && styles.cardUnavailable]}
        activeOpacity={0.9}
        onPress={() => router.push(`/product/${item.productId}`)}
      >
        <Card style={styles.cardInner}>
          <View style={styles.cardContent}>
            <View style={[styles.itemImage, !item.inStock && styles.itemImageUnavailable]}>
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.image} />
              ) : (
                <Ionicons name="image-outline" size={24} color={COLORS.gray[300]} />
              )}
              {!item.inStock ? (
                <View style={styles.stockTag}>
                  <Text style={styles.stockTagText}>Sin stock</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.itemInfo}>
              <View style={styles.titleRow}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.name}
                </Text>
                <TouchableOpacity
                  style={styles.heartButtonInline}
                  activeOpacity={0.7}
                  onPress={() => handleRemoveFromWishlist(item.productId)}
                >
                  <Ionicons name="heart" size={18} color={COLORS.error} />
                </TouchableOpacity>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaChip}>
                  <Ionicons name="storefront-outline" size={12} color={COLORS.primary} />
                  <Text style={styles.metaChipText} numberOfLines={1}>
                    {item.sellerName ?? "Vendedor"}
                  </Text>
                </View>
                {item.category ? (
                  <View style={styles.metaChip}>
                    <Ionicons name="pricetag-outline" size={12} color={COLORS.primary} />
                    <Text style={styles.metaChipText} numberOfLines={1}>
                      {item.category}
                    </Text>
                  </View>
                ) : null}
                {item.inStock ? (
                  <Badge label="Disponible" variant="success" size="sm" />
                ) : null}
              </View>

              {item.description ? (
                <Text style={styles.description} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}

              <View style={styles.bottomRow}>
                <View>
                  <Text style={styles.priceLabel}>Precio</Text>
                  <Text style={styles.itemPrice}>
                    ${item.price.toLocaleString("es-AR")}
                  </Text>
                </View>

                <View style={styles.cardButtons}>
                  {item.inStock ? (
                    <TouchableOpacity
                      style={styles.addToCartButton}
                      activeOpacity={0.8}
                      onPress={() => void handleAddToCart(item)}
                    >
                      <Text style={styles.addToCartText}>Al carrito</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={styles.removeButton}
                      activeOpacity={0.7}
                      onPress={() => handleRemoveFromWishlist(item.productId)}
                    >
                      <Text style={styles.removeButtonText}>Quitar</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          </View>
        </Card>
      </TouchableOpacity>
    </Animated.View>
  );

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
            <Ionicons name="chevron-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mi Wishlist</Text>
          <View style={{ width: 22 }} />
        </View>
      </SafeAreaView>

      {/* Loading state */}
      {isLoading ? (
        <ScreenLoader
          title="Cargando wishlist..."
          subtitle="Preparando tus productos guardados"
          icon="heart-outline"
        />
      ) : (
        <>
          {/* Count */}
          <View style={styles.countContainer}>
            <Text style={styles.countText}>
              {wishlist.length} {wishlist.length === 1 ? "producto guardado" : "productos guardados"}
            </Text>
          </View>

          {/* List */}
          <FlatList
            data={wishlist}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={
              <EmptyState
                icon="heart-outline"
                title="Tu lista de deseos está vacía"
                description="Guardá productos que te gusten para encontrarlos más tarde"
                action={{ label: "Explorar productos", onPress: () => router.push("/(tabs)") }}
              />
            }
          />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryContainer,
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
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "700",
  },
  countContainer: {
    paddingHorizontal: SPACING[4],
    paddingVertical: SPACING[3],
  },
  countText: {
    color: COLORS.gray[500],
    fontSize: 13,
    fontWeight: "600",
  },
  listContent: {
    paddingBottom: 120,
    paddingHorizontal: SPACING[4],
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  separator: {
    height: 12,
  },
  card: {
    borderRadius: 14,
  },
  cardInner: {
    padding: SPACING[3],
    borderRadius: 14,
    backgroundColor: COLORS.surface,
  },
  cardContent: {
    flexDirection: "row",
    gap: 10,
    alignItems: "stretch",
  },
  itemImage: {
    width: 88,
    height: 88,
    backgroundColor: COLORS.gray[50],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  itemInfo: {
    flex: 1,
    gap: 5,
    minHeight: 88,
    justifyContent: "space-between",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  itemName: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.gray[50],
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  metaChipText: {
    color: COLORS.gray[600],
    fontSize: 11,
    fontWeight: "600",
    maxWidth: 112,
  },
  description: {
    color: COLORS.gray[500],
    fontSize: 11,
    lineHeight: 15,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 10,
  },
  priceLabel: {
    color: COLORS.gray[500],
    fontSize: 10,
    fontWeight: "600",
  },
  itemPrice: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "700",
  },
  cardButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    justifyContent: "flex-end",
    flexShrink: 0,
  },
  addToCartButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignSelf: "flex-start",
    marginTop: 2,
  },
  addToCartText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "600",
  },
  outOfStockText: {
    color: COLORS.gray[500],
    fontSize: 13,
    fontWeight: "500",
  },
  removeButton: {
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: "flex-start",
    marginTop: 2,
    backgroundColor: COLORS.white,
  },
  removeButtonText: {
    color: COLORS.gray[500],
    fontSize: 11,
    fontWeight: "500",
  },
  cardUnavailable: {
    opacity: 0.72,
  },
  itemImageUnavailable: {
    opacity: 0.6,
  },
  heartButtonInline: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: COLORS.errorLighter,
    flexShrink: 0,
    marginLeft: 6,
  },
  stockTag: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  stockTagText: {
    color: COLORS.gray[700],
    fontSize: 9,
    fontWeight: "700",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    color: COLORS.gray[500],
    fontSize: 14,
  },
  exploreButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
  },
  exploreButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
});

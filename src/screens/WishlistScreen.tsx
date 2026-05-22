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
import { getErrorMessage } from "@utils/index";
import { WishlistItemApi } from "@/types";

interface WishlistItem {
  id: string;
  productId: number;
  name: string;
  price: number;
  inStock: boolean;
  image: string | null;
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
      // Map API data to our WishlistItem interface based on logs:
      // { "id": 4, "productId": 252, "name": "...", "price": 1, "image": "...", "inStock": true, ... }
      const mappedData: WishlistItem[] = data.map((item: WishlistItemApi) => ({
        id: String(item.id),
        productId: item.productId,
        name: item.name || "Producto sin nombre",
        price: item.price || 0,
        inStock: item.inStock ?? true,
        image: item.image || null,
      }));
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
    <TouchableOpacity
      style={[styles.card, !item.inStock && styles.cardUnavailable]}
      activeOpacity={0.9}
      onPress={() => router.push(`/product/${item.productId}`)}
    >
      <View style={styles.cardContent}>
        {/* Image */}
        <View
          style={[styles.itemImage, !item.inStock && styles.itemImageUnavailable]}
        >
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.image} />
          ) : (
            <Ionicons name="image-outline" size={28} color="#d6d3d1" />
          )}
        </View>

        {/* Info */}
        <View style={styles.itemInfo}>
          <View>
            {item.name ? (
              <Text style={styles.itemName} numberOfLines={1}>
                {item.name}
              </Text>
            ) : null}

            {item.inStock ? (
              <Text style={styles.itemPrice}>
                ${item.price.toLocaleString("es-AR")}
              </Text>
            ) : (
              <Text style={styles.outOfStockText}>Sin stock</Text>
            )}
          </View>

          <View style={styles.cardButtons}>
            {item.inStock ? (
              <TouchableOpacity
                style={styles.addToCartButton}
                activeOpacity={0.8}
                onPress={() => void handleAddToCart(item)}
              >
                <Text style={styles.addToCartText}>Agregar al carrito</Text>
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

        {/* Heart */}
        <TouchableOpacity
          style={styles.heartButton}
          activeOpacity={0.7}
          onPress={() => handleRemoveFromWishlist(item.productId)}
        >
          <Ionicons name="heart" size={22} color="#dc2626" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#c2410c" />
        </View>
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
              <View style={styles.emptyState}>
                <Ionicons name="heart-outline" size={48} color="#d6d3d1" />
                <Text style={styles.emptyText}>
                  Tu lista de deseos está vacía
                </Text>
                <TouchableOpacity
                  style={styles.exploreButton}
                  activeOpacity={0.8}
                  onPress={() => router.push("/(tabs)")}
                >
                  <Text style={styles.exploreButtonText}>Explorá productos</Text>
                </TouchableOpacity>
              </View>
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
  countContainer: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  countText: {
    color: "#78716c",
    fontSize: 13,
  },
  listContent: {
    paddingBottom: 20,
    paddingHorizontal: 14,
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
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardContent: {
    flexDirection: "row",
    gap: 12,
  },
  itemImage: {
    width: 100,
    height: 100,
    backgroundColor: "#f5f5f4",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  itemInfo: {
    flex: 1,
    gap: 2,
    minHeight: 100,
    justifyContent: "space-between",
  },
  itemName: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "600",
  },
  itemPrice: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "700",
  },
  cardButtons: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addToCartButton: {
    backgroundColor: "#c2410c",
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignSelf: "flex-start",
    marginTop: 2,
  },
  addToCartText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
  outOfStockText: {
    color: "#78716c",
    fontSize: 13,
    fontWeight: "500",
  },
  removeButton: {
    borderWidth: 1,
    borderColor: "#d6d3d1",
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignSelf: "flex-start",
    marginTop: 2,
  },
  removeButtonText: {
    color: "#78716c",
    fontSize: 12,
    fontWeight: "500",
  },
  cardUnavailable: {
    opacity: 0.8,
  },
  itemImageUnavailable: {
    opacity: 0.6,
  },
  heartButton: {
    paddingTop: 2,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    color: "#78716c",
    fontSize: 14,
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
});

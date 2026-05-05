import { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { useAppAlert } from "@context/AppAlertContext";
import { useCart } from "@context/CartContext";
import { getWishlist, removeFromWishlist } from "@services/wishlist";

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

  const fetchWishlist = async () => {
    try {
      setIsLoading(true);
      const data = await getWishlist();
      // Map API data to our WishlistItem interface if necessary
      // Assuming backend returns an array of products
      const mappedData: WishlistItem[] = data.map((item: any) => ({
        id: String(item.id),
        productId: item.id,
        name: item.title || item.name || "Producto sin nombre",
        price: item.price || 0,
        inStock: item.stock > 0,
        image: (item.pictures && item.pictures[0]) || null,
      }));
      setWishlist(mappedData);
    } catch (err) {
      console.error("Error fetching wishlist:", err);
      showAlert({
        type: "error",
        title: "Error",
        message: "No se pudo cargar la wishlist",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchWishlist();
    } else {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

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
        title: "Error",
        message: err instanceof Error ? err.message : "No se pudo agregar al carrito",
      });
    }
  };

  const renderItem = ({ item }: { item: WishlistItem }) => (
    <View style={[styles.card, !item.inStock && styles.cardUnavailable]}>
      <View style={styles.cardContent}>
        {/* Image */}
        <View
          style={[styles.itemImage, !item.inStock && styles.itemImageUnavailable]}
        >
          {item.image ? (
            <Ionicons name="image" size={28} color="#c2410c" />
          ) : (
            <Ionicons name="image-outline" size={28} color="#d6d3d1" />
          )}
        </View>

        {/* Info */}
        <View style={styles.itemInfo}>
          <TouchableOpacity onPress={() => router.push(`/product/${item.productId}`)}>
            {item.name ? (
              <Text style={styles.itemName} numberOfLines={1}>
                {item.name}
              </Text>
            ) : null}
          </TouchableOpacity>

          {item.inStock ? (
            <>
              <Text style={styles.itemPrice}>
                ${item.price.toLocaleString("es-AR")}
              </Text>
              <TouchableOpacity
                style={styles.addToCartButton}
                activeOpacity={0.8}
                onPress={() => void handleAddToCart(item)}
              >
                <Text style={styles.addToCartText}>Agregar al carrito</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.outOfStockText}>Sin stock</Text>
              <TouchableOpacity
                style={styles.removeButton}
                activeOpacity={0.7}
                onPress={() => handleRemoveFromWishlist(item.productId)}
              >
                <Text style={styles.removeButtonText}>Quitar</Text>
              </TouchableOpacity>
            </>
          )}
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
    </View>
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
              {wishlist.length} productos guardados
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
    backgroundColor: "#ffffff",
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
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
  },
  countText: {
    color: "#78716c",
    fontSize: 13,
  },
  listContent: {
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  separator: {
    height: 1,
    backgroundColor: "#e7e5e4",
    marginHorizontal: 14,
  },
  card: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  cardContent: {
    flexDirection: "row",
    gap: 12,
  },
  itemImage: {
    width: 72,
    height: 72,
    backgroundColor: "#f5f5f4",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemName: {
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "400",
  },
  itemPrice: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "700",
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
    opacity: 0.6,
  },
  itemImageUnavailable: {
    opacity: 0.5,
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

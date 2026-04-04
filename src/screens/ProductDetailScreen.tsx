import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";

// TODO: reemplazar con datos de la API
const MOCK_PRODUCT = {
  id: "1",
  name: "Zapatillas Nike Sb Malor Te Para Hombre Marrón",
  price: 169999,
  stock: 201,
  description:
    "¡Rompe estas zapatillas! Diseñado para patinadores principiantes, los SB Malor están hechos para soportar largas horas de práctica mientras perfeccionas tus habilidades. Las capas de gamuza y lona ayudan a hacer que sean duraderos y la suela combina un patrón de espiguilla con el patrón circular de los Air Force 1 para ayudar a resaltar tanto el agarre como el movimiento. Póntelos, los Malor están listos para que los destroces.",
  category: "Moda",
  seller: {
    name: "Nike",
    avatar: null,
  },
  images: [null, null, null, null, null, null, null, null, null], // 9 imagenes placeholder
};

export const ProductDetailScreen = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  // TODO: fetch producto por id desde la API usando `id`
  const product = { ...MOCK_PRODUCT, id: id ?? MOCK_PRODUCT.id };
  const isOutOfStock = product.stock === 0;

  const handleDecrement = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const handleIncrement = () => {
    if (quantity < product.stock) setQuantity(quantity + 1);
  };

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    // TODO: agregar al carrito via API/context
  };

  const handleToggleFavorite = () => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    setIsFavorite(!isFavorite);
    // TODO: agregar/quitar de wishlist via API
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={22} color="#ffffff" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.searchBar}
              activeOpacity={0.8}
              onPress={() => router.push("/(tabs)/search")}
            >
              <Ionicons name="search-outline" size={16} color="#78716c" />
              <Text style={styles.searchPlaceholder}>Buscar en Bazaar</Text>
            </TouchableOpacity>

            {isAuthenticated ? (
              <TouchableOpacity onPress={() => router.push("/notifications")}>
                <Ionicons name="notifications-outline" size={22} color="#ffffff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.loginChip}
                onPress={() => router.push("/login")}
              >
                <Text style={styles.loginChipText}>Ingresá</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Nombre */}
        <View style={styles.section}>
          <Text style={styles.productName}>{product.name}</Text>
        </View>

        {/* Imagen del producto */}
        <View style={styles.imageContainer}>
          <View style={styles.imagePlaceholder}>
            <Ionicons name="image-outline" size={64} color="#d6d3d1" />
          </View>
          <View style={styles.imageCounter}>
            <Text style={styles.imageCounterText}>
              {currentImageIndex + 1}/{product.images.length}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.heartButton}
            activeOpacity={0.7}
            onPress={handleToggleFavorite}
          >
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={24}
              color={isFavorite ? "#dc2626" : "#78716c"}
            />
          </TouchableOpacity>
        </View>

        {/* Precio y stock */}
        <View style={styles.section}>
          <Text style={styles.productPrice}>
            $ {product.price.toLocaleString("es-AR")}
          </Text>
          <Text
            style={[
              styles.stockText,
              isOutOfStock && styles.stockTextOut,
            ]}
          >
            {isOutOfStock
              ? "Sin stock"
              : `Stock disponible: ${product.stock}`}
          </Text>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Vendedor */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Vendedor</Text>
          <View style={styles.sellerRow}>
            <View style={styles.sellerAvatar}>
              <Ionicons name="person-outline" size={16} color="#78716c" />
            </View>
            <Text style={styles.sellerName}>{product.seller.name}</Text>
          </View>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Descripcion */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Descripción</Text>
          <Text style={styles.descriptionText}>{product.description}</Text>
        </View>

        {/* Divider */}
        <View style={styles.divider} />

        {/* Categoria */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Categoría</Text>
          <Text style={styles.categoryText}>{product.category}</Text>
        </View>

        {/* Spacer para el bottom bar */}
        <View style={{ height: 90 }} />
      </ScrollView>

      {/* Bottom bar: cantidad + agregar al carrito */}
      <SafeAreaView edges={["bottom"]} style={styles.bottomBarSafeArea}>
        {quantity >= product.stock && !isOutOfStock && (
          <Text style={styles.maxStockMessage}>
            Máximo disponible: {product.stock} {product.stock === 1 ? "unidad" : "unidades"}
          </Text>
        )}
        <View style={styles.bottomBar}>
          {!isOutOfStock && (
            <View style={styles.quantitySelector}>
              <TouchableOpacity onPress={handleDecrement} disabled={quantity <= 1}>
                <Ionicons
                  name="remove-outline"
                  size={18}
                  color={quantity <= 1 ? "#d6d3d1" : "#1c1917"}
                />
              </TouchableOpacity>
              <Text style={styles.quantityText}>{quantity}</Text>
              <TouchableOpacity
                onPress={handleIncrement}
                disabled={quantity >= product.stock}
              >
                <Ionicons
                  name="add-outline"
                  size={18}
                  color={quantity >= product.stock ? "#d6d3d1" : "#1c1917"}
                />
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.addToCartButton,
              isOutOfStock && styles.addToCartButtonDisabled,
            ]}
            activeOpacity={0.8}
            onPress={handleAddToCart}
            disabled={isOutOfStock}
          >
            <Text style={styles.addToCartText}>
              {isOutOfStock ? "Sin stock" : "Agregar al carrito"}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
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
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  searchBar: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
    marginRight: 8,
  },
  searchPlaceholder: {
    color: "#78716c",
    fontSize: 14,
    flex: 1,
  },
  loginChip: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    flexShrink: 0,
  },
  loginChipText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "600",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 90,
  },
  imageContainer: {
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
    position: "relative",
  },
  imagePlaceholder: {
    height: 207,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f4",
  },
  imageCounter: {
    position: "absolute",
    top: 7,
    left: 7,
    backgroundColor: "rgba(210, 209, 205, 0.85)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  imageCounterText: {
    color: "#7c2d12",
    fontSize: 11,
    fontWeight: "500",
  },
  heartButton: {
    position: "absolute",
    top: 7,
    right: 7,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderRadius: 16,
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  productName: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: -0.3,
    lineHeight: 19,
  },
  productPrice: {
    color: "#1c1917",
    fontSize: 24,
    fontWeight: "400",
    letterSpacing: -0.48,
    lineHeight: 29,
  },
  stockText: {
    color: "#1c1917",
    fontSize: 12,
    fontWeight: "400",
    letterSpacing: -0.24,
    marginTop: 4,
  },
  stockTextOut: {
    color: "#b91c1c",
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: "#d9d9d9",
    marginHorizontal: 0,
  },
  sectionLabel: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 8,
  },
  sellerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sellerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
  },
  sellerName: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: -0.28,
  },
  descriptionText: {
    color: "#000000",
    fontSize: 13,
    fontWeight: "400",
    letterSpacing: -0.21,
    lineHeight: 17,
  },
  categoryText: {
    color: "#1e1e1e",
    fontSize: 14,
    fontWeight: "400",
    letterSpacing: -0.28,
  },
  maxStockMessage: {
    color: "#d97706",
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
    paddingVertical: 4,
    backgroundColor: "#fff7ed",
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e7e5e4",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },
  quantitySelector: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 48,
    width: 110,
    paddingHorizontal: 14,
  },
  quantityText: {
    color: "#1c1917",
    fontSize: 11,
    fontWeight: "600",
  },
  addToCartButton: {
    flex: 1,
    backgroundColor: "#c2410c",
    borderRadius: 6,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  addToCartButtonDisabled: {
    opacity: 0.4,
  },
  addToCartText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  bottomBarSafeArea: {
    backgroundColor: "#ffffff",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
});

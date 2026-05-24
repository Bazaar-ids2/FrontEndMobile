import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  Modal,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  Share,
  TextInput,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { useAppAlert } from "@context/AppAlertContext";
import { getInitials } from "@utils/index";
import { useCart } from "@context/CartContext";
import { getProductById, deleteProduct, toggleProductState, changeStock } from "@services/products";
import { addToWishlist, removeFromWishlist, checkWishlistStatus } from "@services/wishlist";
import type { ProductDetailItem } from "@/types";
import { API_BASE_URL } from "@constants/index";
import { NotificationBell } from "@components/index";

export const ProductDetailScreen = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAuthenticated, user } = useAuth();
  const { addItem } = useCart();
  const { width: screenWidth } = useWindowDimensions();
  const [product, setProduct] = useState<ProductDetailItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTogglingState, setIsTogglingState] = useState(false);
  const [productState, setProductState] = useState<string>("ENABLE");
  const [isEditingStock, setIsEditingStock] = useState(false);
  const [editedStock, setEditedStock] = useState("");
  const [isSavingStock, setIsSavingStock] = useState(false);

  const isOwner = user && product && Number(user.id) === product.sellerId;

  const handleSaveStock = async () => {
    if (!product) return;
    const addedStock = parseInt(editedStock, 10);
    if (isNaN(addedStock) || addedStock <= 0) {
      showAlert({ type: "warning", title: "Cantidad inválida", message: "Por favor ingresá un número mayor a 0 para sumar" });
      return;
    }

    setIsSavingStock(true);
    try {
      await changeStock(product.id, addedStock);
      // The backend adds to existing stock, so we update local state accordingly
      setProduct({ ...product, stock: product.stock + addedStock });
      setIsEditingStock(false);
      showAlert({ type: "success", title: "Stock actualizado", message: `Se sumaron ${addedStock} unidades al stock` });
    } catch (err) {
      showAlert({
        type: "error",
        title: "Error",
        message: err instanceof Error ? err.message : "No se pudo actualizar el stock",
      });
    } finally {
      setIsSavingStock(false);
    }
  };

  const handleShare = async () => {
    if (!product) return;

    try {
      // Construction of the redirect URL as requested:
      // GET /products/share/redirect?productId={id}
      const url = `${API_BASE_URL}/products/share/redirect?productId=${product.id}`;
      
      await Share.share({
        message: `¡Mira este producto en Bazaar: ${product.name}!\n\n${url}`,
        title: product.name,
      });
    } catch (err) {
      console.error("Error sharing:", err);
    }
  };

  const loadProduct = useCallback(async () => {
    if (!id) {
      setError("Producto invalido");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const [productResponse, wishlistCheck] = await Promise.all([
        getProductById(id),
        isAuthenticated ? checkWishlistStatus(id) : Promise.resolve(null),
      ]);

      if (isAuthenticated) {
        // La API devuelve un payload con un parámetro "inWishlist" que es un boolean
        setIsFavorite(!!wishlistCheck?.inWishlist);
      } else {
        setIsFavorite(false);
      }

      setProduct(productResponse);
      setProductState(productResponse.rawState ?? "ENABLE");
      setQuantity(1);
      setCurrentImageIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar el producto");
      setProduct(null);
    } finally {
      setIsLoading(false);
    }
  }, [id, isAuthenticated]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const isOutOfStock = product?.stock === 0;
  const currentImage = product?.images[currentImageIndex] ?? null;

  const handleImageScrollEnd = (offsetX: number) => {
    if (!product || product.images.length <= 1) return;
    const rawIndex = Math.round(offsetX / screenWidth);
    const boundedIndex = Math.max(0, Math.min(rawIndex, product.images.length - 1));
    setCurrentImageIndex(boundedIndex);
  };

  const handleDecrement = () => {
    if (quantity > 1) setQuantity(quantity - 1);
  };

  const handleIncrement = () => {
    if (product && quantity < product.stock) setQuantity(quantity + 1);
  };
  const { showAlert } = useAppAlert();

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!product) return;

    setIsAddingToCart(true);
    try {
      await addItem(Number(product.id), quantity);
      showAlert({
        type: "success",
        title: "Agregado al carrito",
        message: `${product.name} (x${quantity}) se agregó al carrito`,
        buttons: [
          { text: "Seguir comprando", style: "cancel" },
          { text: "Ir al carrito", onPress: () => router.push("/(tabs)/cart") },
        ],
      });
    } catch (err) {
      showAlert({
        type: "error",
        title: "Error",
        message: err instanceof Error ? err.message : "No se pudo agregar al carrito",
      });
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!product) return;

    showAlert({
      type: "warning",
      title: "Eliminar publicación",
      message: "¿Estás seguro de que querés eliminar esta publicación? Esta acción no se puede deshacer.",
      buttons: [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Eliminar", 
          style: "destructive", 
          onPress: async () => {
            setIsDeleting(true);
            try {
              await deleteProduct(product.id);
              router.replace("/(tabs)/my-listings");
              showAlert({
                type: "success",
                title: "Publicación eliminada",
                message: "La publicación se eliminó correctamente.",
              });
            } catch (err) {
              showAlert({
                type: "error",
                title: "Error",
                message: err instanceof Error ? err.message : "No se pudo eliminar la publicación",
              });
            } finally {
              setIsDeleting(false);
            }
          } 
        },
      ],
    });
  };

  const handleEditProduct = () => {
    if (!product) return;
    router.push(`/edit-listing/${product.id}`);
  };

  const handleToggleProductState = async () => {
    if (!product) return;
    const isActive = productState !== "DISABLE";
    showAlert({
      type: "warning",
      title: isActive ? "Deshabilitar publicación" : "Habilitar publicación",
      message: isActive
        ? "El producto dejará de aparecer en el catálogo y no podrá ser comprado."
        : "El producto volverá a aparecer en el catálogo.",
      buttons: [
        { text: "Cancelar", style: "cancel" },
        {
          text: isActive ? "Deshabilitar" : "Habilitar",
          style: isActive ? "destructive" : "default",
          onPress: async () => {
            setIsTogglingState(true);
            try {
              const updated = await toggleProductState(product.id);
              setProductState(updated.state);
              showAlert({
                type: "success",
                title: isActive ? "Publicación deshabilitada" : "Publicación habilitada",
                message: isActive
                  ? "El producto ya no es visible en el catálogo."
                  : "El producto vuelve a ser visible en el catálogo.",
              });
            } catch (err) {
              showAlert({
                type: "error",
                title: "Error",
                message: err instanceof Error ? err.message : "No se pudo cambiar el estado",
              });
            } finally {
              setIsTogglingState(false);
            }
          },
        },
      ],
    });
  };

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!product) return;

    const newFavoriteStatus = !isFavorite;
    setIsFavorite(newFavoriteStatus);

    try {
      if (newFavoriteStatus) {
        await addToWishlist(product.id);
      } else {
        await removeFromWishlist(product.id);
      }
    } catch (err) {
      // Revert UI state on error
      setIsFavorite(!newFavoriteStatus);
      showAlert({
        type: "error",
        title: "Error",
        message: err instanceof Error ? err.message : "No se pudo actualizar la wishlist",
      });
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <View style={styles.feedbackState}>
          <ActivityIndicator size="small" color="#c2410c" />
          <Text style={styles.feedbackText}>Cargando producto...</Text>
        </View>
      );
    }

    if (error || !product) {
      return (
        <View style={styles.feedbackState}>
          <Text style={styles.feedbackText}>{error ?? "Producto no encontrado"}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadProduct}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <>
        <View style={styles.section}>
          <Text style={styles.productName}>{product.name}</Text>
        </View>

        <View style={styles.imageContainer}>
          {currentImage ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              bounces={false}
              onMomentumScrollEnd={(event) =>
                handleImageScrollEnd(event.nativeEvent.contentOffset.x)
              }
            >
              {product.images.map((imageUri, index) => (
                <TouchableOpacity
                  key={`${imageUri}-${index}`}
                  activeOpacity={0.95}
                  onPress={() => {
                    setCurrentImageIndex(index);
                    setIsImageViewerOpen(true);
                  }}
                >
                  <Image
                    source={{ uri: imageUri }}
                    style={[styles.productImage, { width: screenWidth }]}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="image-outline" size={64} color="#d6d3d1" />
            </View>
          )}
          <View style={styles.imageCounter}>
            <Text style={styles.imageCounterText}>
              {product.images.length > 0
                ? `${currentImageIndex + 1}/${product.images.length}`
                : "0/0"}
            </Text>
          </View>
          <View style={styles.imageActionsContainer}>
            <TouchableOpacity
              style={styles.imageActionButton}
              activeOpacity={0.7}
              onPress={handleToggleFavorite}
            >
              <Ionicons
                name={isFavorite ? "heart" : "heart-outline"}
                size={22}
                color={isFavorite ? "#dc2626" : "#78716c"}
              />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.imageActionButton} 
              onPress={handleShare}
              activeOpacity={0.7}
            >
              <Ionicons name="share-social-outline" size={22} color="#78716c" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.productPrice}>$ {product.price.toLocaleString("es-AR")}</Text>
          {isOwner ? (
            <View style={styles.ownerStockRow}>
              {isEditingStock ? (
                <View style={styles.stockEditContainer}>
                  <Text style={styles.stockLabelLarge}>Sumar al stock:</Text>
                  <View style={styles.inputPrefixContainer}>
                    <Text style={styles.prefixText}>+</Text>
                    <TextInput
                      style={styles.stockInputLarge}
                      value={editedStock}
                      onChangeText={setEditedStock}
                      keyboardType="number-pad"
                      autoFocus
                    />
                  </View>
                  <TouchableOpacity
                    onPress={handleSaveStock}
                    disabled={isSavingStock}
                    style={styles.stockActionButton}
                  >
                    {isSavingStock ? (
                      <ActivityIndicator size="small" color="#16a34a" />
                    ) : (
                      <Ionicons name="checkmark-circle" size={28} color="#16a34a" />
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setIsEditingStock(false)}
                    style={styles.stockActionButton}
                  >
                    <Ionicons name="close-circle" size={28} color="#dc2626" />
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <Text style={styles.stockLabelLarge}>Stock disponible:</Text>
                  <TouchableOpacity
                    style={styles.stockValueContainer}
                    onPress={() => {
                      setEditedStock("");
                      setIsEditingStock(true);
                    }}
                  >
                    <Text style={styles.stockValueLarge}>{product.stock}</Text>
                    <Ionicons name="add-circle-outline" size={20} color="#c2410c" style={{ marginLeft: 8 }} />
                  </TouchableOpacity>
                </>
              )}
            </View>
          ) : (
            <Text style={[styles.stockText, isOutOfStock ? styles.stockTextOut : undefined]}>
              {isOutOfStock ? "Sin stock" : `Stock disponible: ${product.stock}`}
            </Text>
          )}
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Vendedor</Text>
          <TouchableOpacity 
            style={[styles.sellerRow, product.seller.isBlocked && styles.sellerRowDisabled]}
            onPress={() => !product.seller.isBlocked && router.push(`/user/${product.sellerId}`)}
            disabled={product.seller.isBlocked}
          >
            <View style={[styles.sellerAvatar, product.seller.isBlocked && styles.sellerAvatarBlocked]}>
              {product.seller.avatar ? (
                <Image source={{ uri: product.seller.avatar }} style={styles.sellerAvatarImage} />
              ) : (
                <Text style={styles.sellerAvatarText}>{getInitials(product.seller.name)}</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sellerName, product.seller.isBlocked && styles.sellerNameBlocked]}>
                {product.seller.isBlocked ? "Usuario bloqueado" : product.seller.name}
              </Text>
              {product.seller.isBlocked && (
                <Text style={styles.blockedLabel}>Este usuario no puede realizar operaciones</Text>
              )}
            </View>
            {!product.seller.isBlocked && (
              <Ionicons name="chevron-forward" size={16} color="#a8a29e" style={{ marginLeft: "auto" }} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Descripcion</Text>
          <Text style={styles.descriptionText}>{product.description}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Categoria</Text>
          <Text style={styles.categoryText}>{product.category}</Text>
        </View>

        <View style={{ height: 90 }} />
      </>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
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
              <NotificationBell />
            ) : (
              <TouchableOpacity style={styles.loginChip} onPress={() => router.push("/login")}>
                <Text style={styles.loginChipText}>Ingresa</Text>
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
        {renderContent()}
      </ScrollView>

      {product && !isLoading && !error ? (
        <SafeAreaView edges={["bottom"]} style={styles.bottomBarSafeArea}>
          {quantity >= product.stock && !isOutOfStock ? (
            <Text style={styles.maxStockMessage}>
              Maximo disponible: {product.stock} {product.stock === 1 ? "unidad" : "unidades"}
            </Text>
          ) : null}
          <View style={styles.bottomBar}>
            {isOwner ? (
              <View style={styles.ownerActionsContainer}>
                <View style={styles.ownerSecondaryActions}>
                  <TouchableOpacity
                    style={[styles.ownerSecondaryButton, styles.deleteButton, isDeleting && styles.actionDisabled]}
                    activeOpacity={0.7}
                    onPress={handleDeleteProduct}
                    disabled={isDeleting || isTogglingState}
                  >
                    {isDeleting ? (
                      <ActivityIndicator size="small" color="#dc2626" />
                    ) : (
                      <Ionicons name="trash-outline" size={20} color="#dc2626" />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.ownerSecondaryButton, styles.toggleStateButton, isTogglingState && styles.actionDisabled]}
                    activeOpacity={0.7}
                    onPress={handleToggleProductState}
                    disabled={isDeleting || isTogglingState}
                  >
                    {isTogglingState ? (
                      <ActivityIndicator size="small" color="#c2410c" />
                    ) : (
                      <Ionicons
                        name={productState !== "DISABLE" ? "eye-outline" : "eye-off-outline"}
                        size={20}
                        color="#c2410c"
                      />
                    )}
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.ownerMainButton}
                  activeOpacity={0.8}
                  onPress={handleEditProduct}
                  disabled={isDeleting || isTogglingState}
                >
                  <Ionicons name="create-outline" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={styles.ownerMainButtonText}>Editar publicación</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {!isOutOfStock ? (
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
                ) : null}

                <TouchableOpacity
                  style={[
                    styles.addToCartButton,
                    (isOutOfStock || isAddingToCart) ? styles.addToCartButtonDisabled : undefined,
                  ]}
                  activeOpacity={0.8}
                  onPress={handleAddToCart}
                  disabled={Boolean(isOutOfStock) || isAddingToCart}
                >
                  {isAddingToCart ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.addToCartText}>
                      {isOutOfStock ? "Sin stock" : "Agregar al carrito"}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        </SafeAreaView>
      ) : null}

      <Modal
        visible={isImageViewerOpen}
        animationType="fade"
        transparent
        onRequestClose={() => setIsImageViewerOpen(false)}
      >
        <View style={styles.imageViewerOverlay}>
          <TouchableOpacity
            style={styles.imageViewerCloseButton}
            onPress={() => setIsImageViewerOpen(false)}
          >
            <Ionicons name="close" size={26} color="#ffffff" />
          </TouchableOpacity>

          {product && product.images.length > 0 ? (
            <View style={styles.imageViewerCounter}>
              <Text style={styles.imageViewerCounterText}>
                {`${currentImageIndex + 1}/${product.images.length}`}
              </Text>
            </View>
          ) : null}

          {product && product.images.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              bounces={false}
              contentOffset={{ x: screenWidth * currentImageIndex, y: 0 }}
              onMomentumScrollEnd={(event) =>
                handleImageScrollEnd(event.nativeEvent.contentOffset.x)
              }
              style={styles.imageViewerContent}
            >
              {product.images.map((imageUri, index) => (
                <View key={`${imageUri}-fullscreen-${index}`} style={{ width: screenWidth }}>
                  <Image
                    source={{ uri: imageUri }}
                    style={styles.imageViewerImage}
                    resizeMode="contain"
                  />
                </View>
              ))}
            </ScrollView>
          ) : null}
        </View>
      </Modal>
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
    height: 300,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
  },
  productImage: {
    height: 300,
    width: "100%",
    backgroundColor: "#ffffff",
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
  imageActionsContainer: {
    position: "absolute",
    top: 7,
    right: 7,
    gap: 8,
  },
  imageActionButton: {
    backgroundColor: "#fef3c7",
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
  ownerStockRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stockLabelLarge: {
    fontSize: 16,
    color: "#1c1917",
    fontWeight: "500",
  },
  stockValueContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff7ed",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ffedd5",
  },
  stockValueLarge: {
    fontSize: 20,
    fontWeight: "700",
    color: "#c2410c",
  },
  stockEditContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  stockInputLarge: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#c2410c",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 18,
    fontWeight: "700",
    color: "#1c1917",
    minWidth: 60,
    textAlign: "center",
  },
  inputPrefixContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  prefixText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#c2410c",
  },
  stockActionButton: {
    padding: 4,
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
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f59e0b",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  sellerAvatarText: {
    color: "#7c2d12",
    fontSize: 12,
    fontWeight: "700",
  },
  sellerAvatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  sellerName: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: -0.28,
  },
  sellerNameBlocked: {
    color: "#78716c",
  },
  sellerAvatarBlocked: {
    backgroundColor: "#e7e5e4",
    opacity: 0.8,
  },
  sellerRowDisabled: {
    opacity: 0.9,
  },
  blockedLabel: {
    fontSize: 12,
    color: "#ef4444",
    marginTop: 2,
    fontWeight: "500",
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
  ownerActionsContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ownerSecondaryActions: {
    flexDirection: "row",
    gap: 8,
  },
  ownerSecondaryButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  deleteButton: {
    backgroundColor: "#fef2f2",
    borderColor: "#fee2e2",
  },
  toggleStateButton: {
    backgroundColor: "#fff7ed",
    borderColor: "#ffedd5",
  },
  actionDisabled: {
    opacity: 0.5,
  },
  ownerMainButton: {
    flex: 1,
    height: 48,
    backgroundColor: "#c2410c",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#c2410c",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  ownerMainButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  bottomBarSafeArea: {
    backgroundColor: "#ffffff",
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  feedbackState: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingTop: 60,
  },
  feedbackText: {
    color: "#57534e",
    fontSize: 13,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#c2410c",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  retryButtonText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  imageViewerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.92)",
    justifyContent: "center",
    alignItems: "center",
  },
  imageViewerContent: {
    width: "100%",
    flex: 1,
  },
  imageViewerImage: {
    width: "100%",
    height: "100%",
  },
  imageViewerCloseButton: {
    position: "absolute",
    top: 56,
    right: 18,
    zIndex: 2,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  imageViewerCounter: {
    position: "absolute",
    top: 58,
    left: 18,
    zIndex: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  imageViewerCounterText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
});

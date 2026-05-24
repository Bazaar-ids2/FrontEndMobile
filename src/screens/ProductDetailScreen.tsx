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
import { getInitials, getErrorMessage } from "@utils/index";
import { useCart } from "@context/CartContext";
import { getProductById, deleteProduct, toggleProductState, changeStock } from "@services/products";
import { addToWishlist, removeFromWishlist, checkWishlistStatus } from "@services/wishlist";
import { SkeletonLoader } from "@components/SkeletonLoader";
import { ScreenLoader } from "@components/ScreenLoader";
import { COLORS, SHADOWS, BORDER_RADIUS, OPACITY } from "@constants/colors";
import { FONT_SIZES, FONT_WEIGHTS, LINE_HEIGHTS } from "@constants/typography";
import { SPACING } from "@constants/spacing";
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
      setError(getErrorMessage(err, "No se pudo cargar el producto. Intentá de nuevo."));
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
        message: getErrorMessage(err, "No se pudo agregar al carrito. Intentá de nuevo."),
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
                message: getErrorMessage(err, "No se pudo eliminar la publicación. Intentá de nuevo."),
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
                message: getErrorMessage(err, "No se pudo cambiar el estado. Intentá de nuevo."),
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
        message: getErrorMessage(err, "No se pudo actualizar la lista de deseos. Intentá de nuevo."),
      });
    }
  };

  const renderContent = () => {
    if (error || !product) {
      return (
        <View style={styles.feedbackState}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.gray[300]} />
          <Text style={styles.feedbackText}>{error ?? "Producto no encontrado"}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadProduct}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <>
        {/* ── Full-bleed Hero Image ── */}
        <View style={styles.imageContainer}>
          {currentImage ? (
            <ScrollView
              horizontal pagingEnabled showsHorizontalScrollIndicator={false}
              decelerationRate="fast" bounces={false}
              onMomentumScrollEnd={(e) => handleImageScrollEnd(e.nativeEvent.contentOffset.x)}
            >
              {product.images.map((uri, index) => (
                <TouchableOpacity
                  key={`${uri}-${index}`} activeOpacity={0.97}
                  onPress={() => { setCurrentImageIndex(index); setIsImageViewerOpen(true); }}
                >
                  <Image source={{ uri }} style={[styles.productImage, { width: screenWidth }]} resizeMode="contain" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="image-outline" size={72} color={COLORS.gray[300]} />
            </View>
          )}

          {/* Dots */}
          {product.images.length > 1 && (
            <View style={styles.dotsContainer}>
              {product.images.map((_, i) => (
                <View key={i} style={[styles.dot, i === currentImageIndex && styles.dotActive]} />
              ))}
            </View>
          )}

          <View style={styles.imageActionsContainer}>
            <TouchableOpacity
              style={styles.imageActionButton}
              activeOpacity={0.7}
              onPress={handleToggleFavorite}
            >
              <Ionicons
                name={isFavorite ? "heart" : "heart-outline"}
                size={22}
                color={isFavorite ? COLORS.error : COLORS.gray[700]}
              />
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.imageActionButton} 
              onPress={handleShare}
              activeOpacity={0.7}
            >
              <Ionicons name="share-social-outline" size={22} color={COLORS.gray[700]} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── White "sheet" that overlaps the image ── */}
        <View style={styles.sheet}>

          {/* Category pill + stock inline */}
          <View style={styles.sheetTopRow}>
            <View style={styles.categoryPill}>
              <Ionicons name="pricetag-outline" size={10} color={COLORS.primary} />
              <Text style={styles.categoryPillText}>{product.category}</Text>
            </View>
            {isOutOfStock ? (
              <View style={styles.outOfStockPill}>
                <Text style={styles.outOfStockPillText}>Sin stock</Text>
              </View>
            ) : (
              <View style={styles.inStockPill}>
                <View style={styles.stockDot} />
                <Text style={styles.inStockPillText}>{product.stock} disponibles</Text>
              </View>
            )}
          </View>

          {/* Name */}
          <Text style={styles.productName}>{product.name}</Text>

          {/* Price */}
          <Text style={styles.productPrice}>$ {product.price.toLocaleString("es-AR")}</Text>

          {isOwner && (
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
          )}

          {/* ── Thin divider ── */}
          <View style={styles.sheetDivider} />

          {/* ── Seller row (inline, no card) ── */}
          <TouchableOpacity
            style={[styles.sellerRow, product.seller.isBlocked && styles.sellerRowDisabled]}
            onPress={() => !product.seller.isBlocked && router.push(`/user/${product.sellerId}`)}
            disabled={product.seller.isBlocked}
            activeOpacity={0.7}
          >
            <View style={[styles.sellerAvatar, product.seller.isBlocked && styles.sellerAvatarBlocked]}>
              {product.seller.avatar
                ? <Image source={{ uri: product.seller.avatar }} style={styles.sellerAvatarImage} />
                : <Text style={styles.sellerAvatarText}>{getInitials(product.seller.name)}</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sellerLabel}>Vendido por</Text>
              <Text style={[styles.sellerName, product.seller.isBlocked && styles.sellerNameBlocked]}>
                {product.seller.isBlocked ? "Usuario bloqueado" : product.seller.name}
              </Text>
              {product.seller.isBlocked && (
                <Text style={styles.blockedLabel}>No puede realizar operaciones</Text>
              )}
            </View>
            {!product.seller.isBlocked && (
              <Ionicons name="chevron-forward" size={18} color={COLORS.gray[400]} />
            )}
          </TouchableOpacity>

          {/* ── Thin divider ── */}
          <View style={styles.sheetDivider} />

          {/* ── Description (no title, just text with label) ── */}
          <Text style={styles.descLabel}>Descripción</Text>
          <Text style={styles.descriptionText}>{product.description}</Text>

        </View>

        <View style={{ height: 110 }} />
      </>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" backgroundColor={COLORS.gray[50]} />

      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={22} color={COLORS.white} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.searchBar}
              activeOpacity={0.8}
              onPress={() => router.push("/(tabs)/search")}
            >
              <Ionicons name="search-outline" size={16} color={COLORS.textSecondary} />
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

      {isLoading ? (
        <ScreenLoader
          title="Preparando producto..."
          subtitle="Cargando información y fotos"
          icon="bag-outline"
        />
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {renderContent()}
        </ScrollView>
      )}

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
                      <ActivityIndicator size="small" color={COLORS.error} />
                    ) : (
                      <Ionicons name="trash-outline" size={20} color={COLORS.error} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.ownerSecondaryButton, styles.toggleStateButton, isTogglingState && styles.actionDisabled]}
                    activeOpacity={0.7}
                    onPress={handleToggleProductState}
                    disabled={isDeleting || isTogglingState}
                  >
                    {isTogglingState ? (
                      <ActivityIndicator size="small" color={COLORS.primary} />
                    ) : (
                      <Ionicons
                        name={productState !== "DISABLE" ? "eye-outline" : "eye-off-outline"}
                        size={20}
                        color={COLORS.primary}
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
                  <Ionicons name="create-outline" size={20} color={COLORS.white} style={{ marginRight: 8 }} />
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
                        color={quantity <= 1 ? COLORS.gray[300] : COLORS.textPrimary}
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
                        color={quantity >= product.stock ? COLORS.gray[300] : COLORS.textPrimary}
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
                    <ActivityIndicator size="small" color={COLORS.white} />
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
            <Ionicons name="close" size={26} color={COLORS.white} />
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
    backgroundColor: COLORS.primaryContainer,
  },
  topSafeArea: {
    backgroundColor: COLORS.primary,
  },
  header: {
    backgroundColor: COLORS.primary,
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
    backgroundColor: COLORS.white,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
    marginRight: 8,
  },
  searchPlaceholder: {
    color: COLORS.textSecondary,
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
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "600",
  },
  scroll: {
    flex: 1,
    backgroundColor: COLORS.primaryContainer,
  },
  scrollContent: {
    paddingBottom: 90,
    backgroundColor: COLORS.primaryContainer,
  },
  imageContainer: {
    backgroundColor: COLORS.primaryContainer,
    position: "relative",
  },
  imagePlaceholder: {
    height: 340,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.gray[100],
  },
  productImage: {
    height: 340,
    width: "100%",
    backgroundColor: COLORS.gray[50],
  },
  dotsContainer: {
    position: "absolute",
    bottom: 30,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 5,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  dotActive: {
    width: 16,
    backgroundColor: COLORS.primary,
  },
  imageActionsContainer: {
    position: "absolute",
    top: 14,
    right: 14,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  imageActionButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  // ── Bottom Sheet ───────────────────────────────────────────────────────────
  sheet: {
    backgroundColor: COLORS.primaryContainer,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -26,
    paddingTop: 24,
    paddingHorizontal: 22,
    paddingBottom: 600,
    marginBottom: -600,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 8,
  },
  sheetTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(194, 65, 12, 0.1)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(194, 65, 12, 0.25)",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  categoryPillText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  inStockPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#dcfce7",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  inStockPillText: {
    color: COLORS.successDark,
    fontSize: 11,
    fontWeight: "600",
  },
  outOfStockPill: {
    backgroundColor: COLORS.errorLighter,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  outOfStockPillText: {
    color: COLORS.errorDark,
    fontSize: 11,
    fontWeight: "600",
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
  },
  productName: {
    color: COLORS.gray[900],
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.6,
    lineHeight: 28,
    marginBottom: 6,
  },
  productPrice: {
    color: COLORS.primary,
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -1.2,
    marginBottom: 22,
  },
  ownerStockRow: {
    marginBottom: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stockLabelLarge: {
    fontSize: 16,
    color: COLORS.gray[800],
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
  sheetDivider: {
    height: 1,
    backgroundColor: "rgba(194, 65, 12, 0.15)",
    marginBottom: 20,
  },
  sellerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  sellerLabel: {
    color: COLORS.primaryDark,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 2,
    opacity: 0.6,
  },
  sellerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLighter,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(194, 65, 12, 0.2)",
  },
  sellerAvatarText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  sellerAvatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  sellerName: {
    color: COLORS.gray[900],
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  sellerNameBlocked: {
    color: COLORS.gray[400],
  },
  sellerAvatarBlocked: {
    backgroundColor: COLORS.gray[200],
    opacity: 0.8,
  },
  sellerRowDisabled: {
    opacity: 0.75,
  },
  blockedLabel: {
    fontSize: 11,
    color: COLORS.error,
    marginTop: 1,
    fontWeight: "500",
  },
  descLabel: {
    color: COLORS.primaryDark,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 10,
    opacity: 0.6,
  },
  descriptionText: {
    color: COLORS.gray[800],
    fontSize: 14,
    lineHeight: 23,
    letterSpacing: -0.1,
  },
  // Legacy compat
  section: { paddingHorizontal: 16, paddingVertical: 14 },
  stockText: { color: COLORS.textPrimary, fontSize: 12, fontWeight: "400", marginTop: 4 },
  stockTextOut: { color: COLORS.errorDark, fontWeight: "600" },
  divider: { height: 1, backgroundColor: COLORS.gray[100] },
  sectionLabel: { color: COLORS.gray[900], fontSize: 15, fontWeight: "600", marginBottom: 8 },
  categoryText: { color: COLORS.textPrimary, fontSize: 14, fontWeight: "400" },
  maxStockMessage: {
    color: COLORS.warningDark,
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
    paddingVertical: 4,
    backgroundColor: COLORS.warningLighter,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.gray[100],
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.07,
    shadowRadius: 18,
    elevation: 14,
  },
  quantitySelector: {
    backgroundColor: COLORS.gray[50],
    borderWidth: 1.5,
    borderColor: COLORS.gray[200],
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 52,
    width: 116,
    paddingHorizontal: 14,
  },
  quantityText: {
    color: COLORS.gray[900],
    fontSize: 16,
    fontWeight: "700",
  },
  addToCartButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  addToCartButtonDisabled: {
    opacity: 0.45,
    shadowOpacity: 0,
    elevation: 0,
  },
  addToCartText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.2,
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
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
  },
  deleteButton: {
    backgroundColor: COLORS.errorLighter,
    borderColor: COLORS.errorLighter,
  },
  toggleStateButton: {
    backgroundColor: COLORS.warningLighter,
    borderColor: COLORS.warningLighter,
  },
  actionDisabled: {
    opacity: 0.5,
  },
  ownerMainButton: {
    flex: 1,
    height: 52,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  ownerMainButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "800",
  },
  bottomBarSafeArea: {
    backgroundColor: COLORS.white,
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
    color: COLORS.white,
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
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "600",
  },
});

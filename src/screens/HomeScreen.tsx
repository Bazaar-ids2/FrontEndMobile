import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { getCategories, getRecentProducts, getProductsByCategory } from "@services/products";
import { getInitials, getErrorMessage } from "@utils/index";
import type { CategoryApi, ProductCardItem } from "@/types";
import Animated, { FadeInRight, FadeInUp, FadeInDown } from "react-native-reanimated";
import { Badge } from "@components/Badge";
import { AnimatedPressable } from "@components/AnimatedPressable";
import { COLORS } from "@constants/colors";
import { SPACING } from "@constants/spacing";
import { TEXT_STYLES } from "@constants/typography";

interface CategorySection {
  category: CategoryApi;
  products: ProductCardItem[];
}

export const HomeScreen = () => {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [categories, setCategories] = useState<CategoryApi[]>([]);
  const [categorySections, setCategorySections] = useState<CategorySection[]>([]);
  const [recentProducts, setRecentProducts] = useState<ProductCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const PRODUCTS_PAGE_SIZE = 10;

  const loadRecentProductsWithRetry = useCallback(async (page: number) => {
    try {
      return await getRecentProducts(page, PRODUCTS_PAGE_SIZE);
    } catch {
      return getRecentProducts(page, PRODUCTS_PAGE_SIZE);
    }
  }, []);

  const loadHomeData = useCallback(async (isRefresh = false, append = false) => {
    if (isRefresh) {
      setRefreshing(true);
      setIsLoadingMore(false);
    } else if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    const [categoriesResult, productsResult] = await Promise.allSettled([
      getCategories(),
      loadRecentProductsWithRetry(isRefresh ? 0 : currentPage),
    ]);

    if (categoriesResult.status === "fulfilled") {
      setCategories(categoriesResult.value);
      
      // Load dynamic category sections for the first 2 categories
      if (!append) {
        const topCategories = categoriesResult.value.slice(0, 2);
        try {
          const sectionsData = await Promise.all(
            topCategories.map(async (cat) => {
              const products = await getProductsByCategory(cat.id, 0);
              return { category: cat, products: products.slice(0, 5) };
            })
          );
          setCategorySections(sectionsData.filter(s => s.products.length > 0));
        } catch (e) {
          console.error("Failed to load category sections", e);
        }
      }
    } else if (!append) {
      setCategories([]);
      setCategorySections([]);
    }

    if (productsResult.status === "fulfilled") {
      const hasMoreItems = productsResult.value.length === PRODUCTS_PAGE_SIZE;
      setHasMore(hasMoreItems);

      if (append) {
        setRecentProducts((prev) => [...prev, ...productsResult.value]);
      } else {
        setRecentProducts(productsResult.value);
      }
    } else {
      if (!append) {
        setRecentProducts([]);
        setError(
          getErrorMessage(
            productsResult.reason,
            "No se pudieron cargar los productos. Intentá de nuevo."
          )
        );
      }
    }

    setIsLoading(false);
    setRefreshing(false);
    setIsLoadingMore(false);
  }, [loadRecentProductsWithRetry, currentPage]);

  const onRefresh = useCallback(() => {
    setCurrentPage(0);
    setHasMore(true);
    void loadHomeData(true);
  }, [loadHomeData]);

  const handleEndReached = useCallback(() => {
    if (!isLoadingMore && hasMore && !isLoading && !error) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      void loadHomeData(false, true);
    }
  }, [isLoadingMore, hasMore, isLoading, error, currentPage, loadHomeData]);

  useFocusEffect(
    useCallback(() => {
      void loadHomeData();
    }, [loadHomeData])
  );

  const renderHeader = () => (
    <>
      {/* Hero Section */}
      <Animated.View entering={FadeInDown.duration(400)} style={styles.heroContainer}>
        <View style={styles.heroBackground}>
          <View style={styles.heroContent}>
            <Text style={styles.heroTitle}>
              {isAuthenticated ? `¡Hola, ${user?.name?.split(' ')[0] || 'de nuevo'}!` : "Bienvenido a Bazaar"}
            </Text>
            <Text style={styles.heroSubtitle}>Descubrí lo mejor en tendencias y novedades hoy.</Text>
          </View>
        </View>
      </Animated.View>

      {/* Categories */}
      {categories.length > 0 && (
        <View style={styles.categoriesSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesRow}
          >
            {categories.map((cat, index) => (
              <Animated.View
                key={String(cat.id)}
                entering={FadeInRight.delay(index * 50).duration(300)}
              >
                <TouchableOpacity
                  style={styles.categoryChip}
                  activeOpacity={0.8}
                  onPress={() =>
                    router.push({
                      pathname: "/(tabs)/search",
                      params: { category: String(cat.id) },
                    })
                  }
                >
                  <Text style={styles.categoryText}>{cat.title}</Text>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Dynamic Category Sections */}
      {categorySections.map((section, index) => (
        <Animated.View 
          key={String(section.category.id)} 
          style={styles.dynamicSection}
          entering={FadeInUp.delay(200 + index * 100).duration(400)}
        >
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.dynamicSectionTitle}>Lo mejor en {section.category.title}</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => router.push({ pathname: "/(tabs)/search", params: { category: String(section.category.id) } })}
            >
              <Text style={styles.seeMoreText}>Ver más</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalProductsRow}>
            {section.products.map((item) => (
              <AnimatedPressable
                key={String(item.id)}
                style={styles.horizontalProductCard}
                onPress={() => router.push(`/product/${item.id}`)}
              >
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.horizontalProductImage} />
                ) : (
                  <View style={styles.horizontalProductImagePlaceholder}>
                    <Ionicons name="image-outline" size={24} color="#d6d3d1" />
                  </View>
                )}
                <View style={styles.horizontalProductInfo}>
                  <Text style={styles.horizontalProductName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text style={styles.horizontalProductPrice}>
                    ${item.price.toLocaleString("es-AR")}
                  </Text>
                </View>
              </AnimatedPressable>
            ))}
          </ScrollView>
        </Animated.View>
      ))}

      {/* Recent Products Title & States */}
      <View style={styles.recentSectionHeader}>
        <Text style={styles.sectionTitle}>Recién publicados</Text>
      </View>
      
      {isLoading && !refreshing && (
        <View style={styles.feedbackState}>
          <ActivityIndicator size="small" color="#c2410c" />
          <Text style={styles.feedbackText}>Cargando productos...</Text>
        </View>
      )}

      {error && !isLoading && (
        <View style={styles.feedbackState}>
          <Ionicons name="alert-circle-outline" size={36} color="#c2410c" />
          <Text style={styles.feedbackText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => void loadHomeData()}>
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      )}

      {recentProducts.length === 0 && !isLoading && !error && (
        <View style={styles.feedbackState}>
          <Text style={styles.feedbackText}>Todavía no hay productos publicados</Text>
        </View>
      )}
    </>
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Top Header Fixed */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            {isAuthenticated ? (
              <TouchableOpacity
                style={styles.avatarButton}
                activeOpacity={0.8}
                onPress={() => router.push("/profile")}
              >
                {user?.profile_picture_url ? (
                  <Image
                    source={{ uri: user.profile_picture_url }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarInitials}>{getInitials(user?.name)}</Text>
                  </View>
                )}
              </TouchableOpacity>
            ) : null}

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

      <FlatList
        data={recentProducts}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        columnWrapperStyle={styles.productsRow}
        contentContainerStyle={styles.mainScrollContent}
        showsVerticalScrollIndicator={false}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#c2410c"]}
            tintColor="#c2410c"
          />
        }
        ListHeaderComponent={renderHeader}
        ListFooterComponent={
          isLoadingMore ? (
            <View style={styles.loadingMore}>
              <ActivityIndicator size="small" color="#c2410c" />
            </View>
          ) : <View style={{ height: 20 }} />
        }
        renderItem={({ item, index }) => (
          <Animated.View
            entering={FadeInUp.delay((index % PRODUCTS_PAGE_SIZE) * 50).duration(300)}
            style={{ flex: 1 }}
          >
            <AnimatedPressable
              style={styles.productCard}
              onPress={() => router.push(`/product/${item.id}`)}
            >
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.productImage} />
              ) : (
                <View style={styles.productImagePlaceholder}>
                  <Ionicons name="image-outline" size={32} color="#d6d3d1" />
                </View>
              )}
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.productPrice}>
                  ${item.price.toLocaleString("es-AR")}
                </Text>
                <Text style={styles.productSeller} numberOfLines={1}>
                  {item.seller}
                </Text>
              </View>
            </AnimatedPressable>
          </Animated.View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fafaf9", // Slightly lighter background for the whole page
  },
  topSafeArea: {
    backgroundColor: "#c2410c",
  },
  header: {
    backgroundColor: "#c2410c",
    paddingTop: 8,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  avatarButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    marginRight: 8,
    flexShrink: 0,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.2)",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarFallback: {
    flex: 1,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: "#c2410c",
    fontSize: 14,
    fontWeight: "700",
  },
  mainScrollContent: {
    paddingBottom: 20,
  },
  // Hero Section
  heroContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 20,
    borderRadius: 16,
    overflow: "hidden",
    elevation: 4,
    shadowColor: "#ea580c",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  heroBackground: {
    backgroundColor: "#ea580c",
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  heroContent: {
    flex: 1,
  },
  heroTitle: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 6,
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    fontWeight: "500",
    lineHeight: 18,
  },
  // Categories Section
  categoriesSection: {
    marginBottom: 24,
  },
  categoriesRow: {
    paddingHorizontal: 16,
    gap: 10,
  },
  categoryChip: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  categoryText: {
    color: "#44403c",
    fontSize: 13,
    fontWeight: "600",
  },
  // Dynamic Section
  dynamicSection: {
    marginBottom: 24,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  dynamicSectionTitle: {
    color: "#1c1917",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  seeMoreText: {
    color: "#ea580c",
    fontSize: 13,
    fontWeight: "600",
  },
  horizontalProductsRow: {
    paddingHorizontal: 16,
    gap: 12,
  },
  horizontalProductCard: {
    width: 140,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#f5f5f4",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  horizontalProductImagePlaceholder: {
    height: 140,
    backgroundColor: "#f5f5f4",
    alignItems: "center",
    justifyContent: "center",
  },
  horizontalProductImage: {
    height: 140,
    width: "100%",
    backgroundColor: "#f5f5f4",
  },
  horizontalProductInfo: {
    padding: 10,
    gap: 4,
  },
  horizontalProductName: {
    color: "#292524",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
    height: 32,
  },
  horizontalProductPrice: {
    color: "#c2410c",
    fontSize: 14,
    fontWeight: "800",
  },
  // Recent Section
  recentSectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    color: "#1c1917",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  productsList: {
    paddingBottom: 12,
  },
  productsRow: {
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 12,
  },
  loadingMore: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  productCard: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    flex: 1,
    borderWidth: 1,
    borderColor: "#f5f5f4",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  productImagePlaceholder: {
    height: 150,
    backgroundColor: "#f5f5f4",
    alignItems: "center",
    justifyContent: "center",
  },
  productImage: {
    height: 150,
    width: "100%",
    backgroundColor: "#f5f5f4",
  },
  productInfo: {
    padding: 12,
    gap: 4,
  },
  productName: {
    color: "#292524",
    fontSize: 13,
    fontWeight: "600",
  },
  productPrice: {
    color: "#c2410c",
    fontSize: 16,
    fontWeight: "800",
  },
  productSeller: {
    color: "#78716c",
    fontSize: 11,
    fontWeight: "500",
    marginTop: 2,
  },
  feedbackState: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 32,
  },
  feedbackText: {
    color: "#78716c",
    fontSize: 14,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#ea580c",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 8,
  },
  retryButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
});

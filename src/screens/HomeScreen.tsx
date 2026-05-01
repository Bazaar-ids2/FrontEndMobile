import {
  View,
  Text,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  FlatList,
} from "react-native";
import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { getCategories, getRecentProducts } from "@services/products";
import type { CategoryApi, ProductCardItem } from "@/types";
import Animated, { FadeInDown, FadeInRight, FadeInUp } from "react-native-reanimated";
import { AnimatedPressable } from "@components/AnimatedPressable";

const getInitials = (fullName?: string) => {
  if (!fullName) return "US";

  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "US";

  const first = parts[0]?.charAt(0) ?? "";
  const second = (parts[1]?.charAt(0) ?? parts[0]?.charAt(1) ?? "") as string;

  return `${first}${second}`.toUpperCase();
};

export const HomeScreen = () => {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [categories, setCategories] = useState<CategoryApi[]>([]);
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
    } else if (!append) {
      setCategories([]);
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
          productsResult.reason instanceof Error
            ? productsResult.reason.message
            : "No se pudieron cargar los productos"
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

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
          {isAuthenticated ? (
            <TouchableOpacity
              style={styles.avatarButton}
              activeOpacity={0.8}
              onPress={() => router.push("/profile")}
            >
              {user?.profileImageUrl ? (
                <Image
                  source={{ uri: user.profileImageUrl }}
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

        {/* Search bar */}
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#c2410c"]}
            tintColor="#c2410c"
          />
        }
      >
        {/* Categories */}
        <View style={styles.categoriesSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesRow}
          >
            {categories.map((cat, index) => (
              <Animated.View
                key={String(cat.id)}
                entering={FadeInRight.delay(index * 60).duration(300)}
              >
                <TouchableOpacity
                  style={styles.categoryChip}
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

        {/* Recent products */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recién publicados</Text>
          {isLoading ? (
            <View style={styles.feedbackState}>
              <ActivityIndicator size="small" color="#c2410c" />
              <Text style={styles.feedbackText}>Cargando productos...</Text>
            </View>
          ) : error ? (
            <View style={styles.feedbackState}>
              <Text style={styles.feedbackText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={() => void loadHomeData()}>
                <Text style={styles.retryButtonText}>Reintentar</Text>
              </TouchableOpacity>
            </View>
          ) : recentProducts.length === 0 ? (
            <View style={styles.feedbackState}>
              <Text style={styles.feedbackText}>Todavía no hay productos publicados</Text>
            </View>
          ) : (
            <FlatList
              data={recentProducts}
              keyExtractor={(item) => String(item.id)}
              numColumns={2}
              columnWrapperStyle={styles.productsRow}
              contentContainerStyle={styles.productsList}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false}
              onEndReached={handleEndReached}
              onEndReachedThreshold={0.3}
              ListFooterComponent={
                isLoadingMore ? (
                  <View style={styles.loadingMore}>
                    <ActivityIndicator size="small" color="#c2410c" />
                  </View>
                ) : null
              }
              renderItem={({ item, index }) => (
                <Animated.View
                  entering={FadeInUp.delay(index * 50).duration(300)}
                  style={{ width: "50%" }}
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
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
  },
  categoriesSection: {
    paddingTop: 6,
    paddingBottom: 15,
    paddingLeft: 16,
    backgroundColor: "#c2410c",
  },
  topSafeArea: {
    backgroundColor: "#c2410c",
  },
  header: {
    backgroundColor: "#c2410c",
    paddingTop: 8,
    paddingBottom: 16,
    paddingHorizontal: 16,
    gap: 12,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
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
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarFallback: {
    flex: 1,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: "#7C2D12",
    fontSize: 12,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  section: {
    marginTop: 20,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 12,
  },
  categoriesRow: {
    gap: 8,
    paddingRight: 16,
  },
  categoryChip: {
    backgroundColor: "#c2410c",
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: "#e7e5e4",
  },
  categoryText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "500",
  },
  productsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  productsList: {
    paddingBottom: 12,
  },
  productsRow: {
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
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  productImagePlaceholder: {
    height: 120,
    backgroundColor: "#f5f5f4",
    alignItems: "center",
    justifyContent: "center",
  },
  productImage: {
    height: 120,
    width: "100%",
    backgroundColor: "#f5f5f4",
  },
  productInfo: {
    padding: 10,
    gap: 3,
  },
  productName: {
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "600",
  },
  productPrice: {
    color: "#c2410c",
    fontSize: 15,
    fontWeight: "700",
  },
  productSeller: {
    color: "#78716c",
    fontSize: 11,
    fontWeight: "400",
  },
  feedbackState: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 24,
  },
  feedbackText: {
    color: "#57534e",
    fontSize: 13,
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
});

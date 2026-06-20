import React, { Fragment, useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  FlatList,
  ViewStyle,
  TextStyle,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { getCategories, getRecentProducts, getProductsByCategory } from "@services/products";
import { getInitials, getErrorMessage , formatPrice} from "@utils/index";
import type { CategoryApi, ProductCardItem } from "@/types";
import Animated, {
  FadeInRight,
  FadeInUp,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  interpolate,
  Extrapolation,
} from "react-native-reanimated";
import { AnimatedPressable, NotificationBell, SkeletonLoader, FadeInImage } from "@components/index";
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { SPACING } from "@constants/spacing";

interface CategorySection {
  category: CategoryApi;
  products: ProductCardItem[];
}

export const HomeScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const router = useRouter();
  // Header gains a soft shadow once the content scrolls beneath it.
  const scrollY = useSharedValue(0);
  const headerShadowStyle = useAnimatedStyle(() => {
    const t = interpolate(scrollY.value, [0, 24], [0, 1], Extrapolation.CLAMP);
    return {
      shadowOpacity: 0.22 * t,
      shadowRadius: 8 * t,
      elevation: 8 * t,
    };
  });
  const { isAuthenticated, user } = useAuth();
  const [categories, setCategories] = useState<CategoryApi[]>([]);
  const [categorySections, setCategorySections] = useState<CategorySection[]>([]);
  const [recentProducts, setRecentProducts] = useState<ProductCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currentPageRef = useRef(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const onEndReachedCalledDuringMomentum = useRef(false);
  const PRODUCTS_PAGE_SIZE = 10;

  const isLoadingRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);

  const loadRecentProductsWithRetry = useCallback(async (page: number) => {
    try {
      return await getRecentProducts(page, PRODUCTS_PAGE_SIZE);
    } catch {
      return getRecentProducts(page, PRODUCTS_PAGE_SIZE);
    }
  }, []);

  const loadHomeData = useCallback(async (isRefresh = false, append = false, pageToLoad?: number) => {
    if (isLoadingRef.current) {
      return;
    }
    isLoadingRef.current = true;
    const effectivePage = pageToLoad ?? (isRefresh ? 0 : append ? currentPageRef.current + 1 : 0);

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
      loadRecentProductsWithRetry(effectivePage),
    ]);

    if (categoriesResult.status === "fulfilled") {
      setCategories(categoriesResult.value);
      
      if (!append) {
        const topCategories = categoriesResult.value.slice(0, 4);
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
        setRecentProducts((prev) => {
          const combined = [...prev, ...productsResult.value];
          const uniqueMap = new Map();
          combined.forEach(item => uniqueMap.set(item.id, item));
          return Array.from(uniqueMap.values());
        });
        currentPageRef.current = effectivePage;
      } else {
        setRecentProducts(productsResult.value);
        currentPageRef.current = effectivePage;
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
    isLoadingRef.current = false;
  }, [loadRecentProductsWithRetry]);

  const onRefresh = useCallback(() => {
    currentPageRef.current = 0;
    setHasMore(true);
    void loadHomeData(true, false, 0);
  }, [loadHomeData]);

  const handleEndReached = useCallback(() => {
    if (
      onEndReachedCalledDuringMomentum.current ||
      isLoadingMore ||
      !hasMore ||
      isLoading ||
      !!error
    ) {
      return;
    }
    onEndReachedCalledDuringMomentum.current = true;
    const nextPage = currentPageRef.current + 1;
    void loadHomeData(false, true, nextPage);
  }, [hasMore, isLoadingMore, isLoading, error, loadHomeData]);

  useEffect(() => {
    if (hasLoadedOnceRef.current) {
      return;
    }
    hasLoadedOnceRef.current = true;
    void loadHomeData(false, false, undefined);
  }, [loadHomeData]);

  const renderHeader = () => {
    const findCategoryId = (keyword: string) => {
      const cat = categories.find(c => c.title.toLowerCase().includes(keyword.toLowerCase()));
      return cat ? String(cat.id) : undefined;
    };

    const deportesCatId = findCategoryId("deporte");
    const deportesParams = deportesCatId ? { category: deportesCatId } : { q: "deporte" };

    const hogarCatId = findCategoryId("hogar") || findCategoryId("electro");
    const hogarParams = hogarCatId ? { category: hogarCatId } : { q: "electrodoméstico" };

    const bebidasCatId = findCategoryId("bebida") || findCategoryId("super");
    const bebidasParams = bebidasCatId ? { category: bebidasCatId } : { q: "bebida" };

    interface PromoBannerFull {
      type: "full";
      title: string;
      subtitle: string;
      buttonText: string;
      icon: keyof typeof Ionicons.glyphMap;
      bgStyle: ViewStyle;
      buttonTextStyle: TextStyle;
      action: () => void;
    }

    interface PromoBannerSplit {
      type: "split";
      items: {
        title: string;
        buttonText: string;
        icon: keyof typeof Ionicons.glyphMap;
        bgStyle: ViewStyle;
        buttonTextStyle: TextStyle;
        action: () => void;
      }[];
    }

    type PromoBanner = PromoBannerFull | PromoBannerSplit;

    const PROMO_BANNERS: PromoBanner[] = [
      {
        type: "full",
        title: "¡Vendé y ganá!",
        subtitle: "Publicá tus productos y llegá a miles de compradores.",
        buttonText: "Empezar a vender",
        icon: "storefront-outline",
        bgStyle: styles.promoBgOrange,
        buttonTextStyle: styles.promoTextOrange,
        action: () => router.push("/new-listing"),
      },
      {
        type: "full",
        title: "Modo Fitness",
        subtitle: "Explorá lo último en deportes y aire libre.",
        buttonText: "Explorar deportes",
        icon: "bicycle-outline",
        bgStyle: styles.promoBgBlue,
        buttonTextStyle: styles.promoTextBlue,
        action: () => router.push({ pathname: "/(tabs)/search", params: deportesParams }),
      },
      {
        type: "split",
        items: [
          {
            title: "Renová\ntu casa",
            buttonText: "Hogar",
            icon: "home-outline",
            bgStyle: styles.promoBgGreen,
            buttonTextStyle: styles.promoTextGreen,
            action: () => router.push({ pathname: "/(tabs)/search", params: hogarParams }),
          },
          {
            title: "Bebidas y\nMarket",
            buttonText: "Bebidas",
            icon: "wine-outline",
            bgStyle: styles.promoBgPurple,
            buttonTextStyle: styles.promoTextPurple,
            action: () => router.push({ pathname: "/(tabs)/search", params: bebidasParams }),
          }
        ]
      },
    ];

    return (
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

      {/* Quick Actions */}
      <View style={styles.quickActionsSection}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickActionsRow}
        >
          {/* Wishlist */}
          <Animated.View entering={FadeInRight.delay(50).duration(300)}>
            <TouchableOpacity style={styles.quickActionItem} activeOpacity={0.7} onPress={() => router.push("/wishlist")}>
              <View style={styles.quickActionIconContainer}>
                <Ionicons name="heart-outline" size={24} color={COLORS.primary} />
              </View>
              <Text style={styles.quickActionText}>Favoritos</Text>
            </TouchableOpacity>
          </Animated.View>
          
          {/* Profile */}
          <Animated.View entering={FadeInRight.delay(100).duration(300)}>
            <TouchableOpacity style={styles.quickActionItem} activeOpacity={0.7} onPress={() => router.push("/profile")}>
              <View style={styles.quickActionIconContainer}>
                <Ionicons name="person-outline" size={24} color={COLORS.primary} />
              </View>
              <Text style={styles.quickActionText}>Mi Perfil</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Orders */}
          <Animated.View entering={FadeInRight.delay(150).duration(300)}>
            <TouchableOpacity style={styles.quickActionItem} activeOpacity={0.7} onPress={() => router.push("/(tabs)/orders")}>
              <View style={styles.quickActionIconContainer}>
                <Ionicons name="bag-check-outline" size={24} color={COLORS.primary} />
              </View>
              <Text style={styles.quickActionText}>Mis Compras</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Sell */}
          <Animated.View entering={FadeInRight.delay(200).duration(300)}>
            <TouchableOpacity style={styles.quickActionItem} activeOpacity={0.7} onPress={() => router.push("/new-listing")}>
              <View style={styles.quickActionIconContainer}>
                <Ionicons name="add-circle-outline" size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.quickActionText}>Vender</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </View>

      {/* Dynamic Category Sections & Banners Intertwined */}
      {Array.from({ length: Math.max(categorySections.length, PROMO_BANNERS.length) }).map((_, index) => {
        const section = categorySections[index];
        const banner = PROMO_BANNERS[index];
        
        return (
        <Fragment key={`block-${index}`}>
          {section && (
            <Animated.View 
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
                      <FadeInImage source={{ uri: item.image }} style={styles.horizontalProductImage} />
                    ) : (
                      <View style={styles.horizontalProductImagePlaceholder}>
                        <Ionicons name="image-outline" size={24} color={COLORS.gray[400]} />
                      </View>
                    )}
                    <View style={styles.horizontalProductInfo}>
                      <Text style={styles.horizontalProductName} numberOfLines={2}>
                        {item.name}
                      </Text>
                      <Text style={styles.horizontalProductPrice}>
                        {formatPrice(item.price)}
                      </Text>
                    </View>
                  </AnimatedPressable>
                ))}
              </ScrollView>
            </Animated.View>
          )}

          {/* Dynamic Promo Banners */}
          {banner && banner.type === "full" && (
            <Animated.View entering={FadeInUp.delay(350).duration(400)} style={styles.promoBannerContainer}>
              <View style={[styles.promoBanner, banner.bgStyle]}>
                <View style={styles.promoBannerContent}>
                  <Text style={styles.promoBannerTitle}>{banner.title}</Text>
                  <Text style={styles.promoBannerSubtitle}>{banner.subtitle}</Text>
                  <TouchableOpacity style={styles.promoBannerButton} onPress={banner.action}>
                    <Text style={[styles.promoBannerButtonText, banner.buttonTextStyle]}>
                      {banner.buttonText}
                    </Text>
                  </TouchableOpacity>
                </View>
                <Ionicons name={banner.icon} size={80} color="rgba(255,255,255,0.2)" style={styles.promoBannerIcon} />
              </View>
            </Animated.View>
          )}

          {/* Split Square Banners */}
          {banner && banner.type === "split" && (
            <Animated.View entering={FadeInUp.delay(350).duration(400)} style={styles.promoBannerRow}>
              {banner.items.map((subBanner, subIndex) => (
                <TouchableOpacity 
                  key={subIndex} 
                  style={[styles.promoBannerSquare, subBanner.bgStyle]} 
                  activeOpacity={0.85}
                  onPress={subBanner.action}
                >
                  <View style={styles.promoBannerSquareContent}>
                    <Text style={styles.promoBannerSquareTitle}>{subBanner.title}</Text>
                    <View style={styles.promoBannerSquareButton}>
                      <Text style={[styles.promoBannerSquareButtonText, subBanner.buttonTextStyle]}>{subBanner.buttonText}</Text>
                    </View>
                  </View>
                  <Ionicons name={subBanner.icon} size={70} color="rgba(255,255,255,0.2)" style={styles.promoBannerSquareIcon} />
                </TouchableOpacity>
              ))}
            </Animated.View>
          )}
        </Fragment>
        );
      })}

      {/* Recent Products Title & States */}
      <View style={styles.recentSectionHeader}>
        <Text style={styles.sectionTitle}>Recién publicados</Text>
      </View>
      
      {isLoading && !refreshing ? (
        <View style={{ paddingHorizontal: SPACING[4], paddingTop: SPACING[1], paddingBottom: SPACING[4] }}>
          {Array.from({ length: 3 }).map((_, idx) => (
            <View key={idx} style={{ marginBottom: SPACING[6] }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: SPACING[3] }}>
                <SkeletonLoader height={24} width={150} borderRadius={4} />
                <SkeletonLoader height={20} width={60} borderRadius={4} />
              </View>
              <View style={{ flexDirection: "row", gap: SPACING[3] }}>
                <View style={{ flex: 1 }}>
                  <SkeletonLoader height={160} borderRadius={12} />
                  <SkeletonLoader height={20} width="80%" style={{ marginTop: 8 }} />
                  <SkeletonLoader height={24} width="40%" style={{ marginTop: 4 }} />
                </View>
                <View style={{ flex: 1 }}>
                  <SkeletonLoader height={160} borderRadius={12} />
                  <SkeletonLoader height={20} width="80%" style={{ marginTop: 8 }} />
                  <SkeletonLoader height={24} width="40%" style={{ marginTop: 4 }} />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <>
          {error && (
            <View style={styles.feedbackState}>
              <Ionicons name="alert-circle-outline" size={36} color={COLORS.primary} />
              <Text style={styles.feedbackText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={() => void loadHomeData()}>
                <Text style={styles.retryButtonText}>Reintentar</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </>
    );
  };

  if (isLoading && !refreshing) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" backgroundColor={COLORS.primary} />
        <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
          <View style={styles.header}>
            <View style={styles.headerTop}>
              <View style={[styles.searchBar, { flex: 1 }]}>
                <Ionicons name="search-outline" size={16} color={COLORS.textSecondary} />
                <Text style={styles.searchPlaceholder}>Buscar en Bazaar</Text>
              </View>
            </View>
          </View>
        </SafeAreaView>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: SPACING[4] }} showsVerticalScrollIndicator={false}>
          <SkeletonLoader height={140} borderRadius={16} style={{ marginBottom: SPACING[6] }} />
          
          <View style={{ flexDirection: 'row', gap: SPACING[3], marginBottom: SPACING[8] }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonLoader key={i} height={80} width={80} borderRadius={16} />
            ))}
          </View>

          {Array.from({ length: 2 }).map((_, idx) => (
            <View key={idx} style={{ marginBottom: SPACING[8] }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: SPACING[4] }}>
                <SkeletonLoader height={24} width={140} borderRadius={6} />
                <SkeletonLoader height={20} width={60} borderRadius={6} />
              </View>
              <View style={{ flexDirection: "row", gap: SPACING[3] }}>
                <View style={{ flex: 1 }}>
                  <SkeletonLoader height={160} borderRadius={16} />
                  <SkeletonLoader height={16} width="90%" style={{ marginTop: SPACING[3] }} />
                  <SkeletonLoader height={18} width="40%" style={{ marginTop: SPACING[1] }} />
                </View>
                <View style={{ flex: 1 }}>
                  <SkeletonLoader height={160} borderRadius={16} />
                  <SkeletonLoader height={16} width="90%" style={{ marginTop: SPACING[3] }} />
                  <SkeletonLoader height={18} width="40%" style={{ marginTop: SPACING[1] }} />
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Top Header Fixed */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <Animated.View style={[styles.header, headerShadowStyle]}>
          <View style={styles.headerTop}>
            {isAuthenticated ? (
              <TouchableOpacity
                style={styles.avatarButton}
                activeOpacity={0.8}
                onPress={() => router.push("/profile")}
              >
                {user?.profile_picture_url ? (
                  <FadeInImage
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
              <Ionicons name="search-outline" size={16} color={COLORS.textSecondary} />
              <Text style={styles.searchPlaceholder}>Buscar en Bazaar</Text>
            </TouchableOpacity>
            
            {isAuthenticated ? (
              <NotificationBell />
            ) : (
              <TouchableOpacity
                style={styles.loginChip}
                onPress={() => router.push("/login")}
              >
                <Text style={styles.loginChipText}>Ingresá</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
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
        onScroll={(e) => {
          scrollY.value = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
        onMomentumScrollBegin={() => {
          onEndReachedCalledDuringMomentum.current = false;
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
        ListHeaderComponent={renderHeader()}
        ListFooterComponent={
          isLoadingMore ? (
            <View style={styles.loadingMore}>
              <ActivityIndicator size="small" color={COLORS.primary} />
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
                <FadeInImage source={{ uri: item.image }} style={styles.productImage} />
              ) : (
                <View style={styles.productImagePlaceholder}>
                  <Ionicons name="image-outline" size={32} color={COLORS.gray[400]} />
                </View>
              )}
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.productPrice}>
                  {formatPrice(item.price)}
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

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topSafeArea: {
    backgroundColor: COLORS.primary,
    zIndex: 10,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 8,
    paddingBottom: 16,
    paddingHorizontal: 16,
    zIndex: 10,
    shadowColor: COLORS.primaryDarker,
    shadowOffset: { width: 0, height: 4 },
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
    backgroundColor: COLORS.surface,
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
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  mainScrollContent: {
    paddingBottom: 20,
  },
  heroContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 20,
    borderRadius: 16,
    overflow: "hidden",
    elevation: 4,
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  heroBackground: {
    backgroundColor: COLORS.primaryLight,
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
  quickActionsSection: {
    marginBottom: 28,
  },
  quickActionsRow: {
    paddingHorizontal: 16,
    gap: 16,
  },
  quickActionItem: {
    alignItems: "center",
    gap: 8,
    width: 76,
  },
  quickActionIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 3,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
  },
  quickActionText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  promoBannerContainer: {
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  promoBanner: {
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    position: "relative",
  },
  promoBgOrange: { backgroundColor: COLORS.primaryLight },
  promoTextOrange: { color: COLORS.primaryDark },
  promoBgBlue: { backgroundColor: COLORS.info },
  promoTextBlue: { color: COLORS.infoDark },
  promoBgGreen: { backgroundColor: COLORS.success },
  promoTextGreen: { color: COLORS.successDark },
  promoBgPurple: { backgroundColor: "#8b5cf6" },
  promoTextPurple: { color: "#5b21b6" },
  promoBannerRow: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginBottom: 24,
    gap: 16,
  },
  promoBannerSquare: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
    padding: 16,
    justifyContent: "space-between",
    shadowColor: COLORS.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  promoBannerSquareContent: {
    flex: 1,
    zIndex: 2,
    justifyContent: "space-between",
  },
  promoBannerSquareTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 20,
  },
  promoBannerSquareButton: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: "flex-start",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  promoBannerSquareButtonText: {
    fontSize: 11,
    fontWeight: "800",
  },
  promoBannerSquareIcon: {
    position: "absolute",
    right: -10,
    bottom: -15,
    transform: [{ rotate: "-15deg" }],
    zIndex: 1,
  },
  promoBannerContent: {
    flex: 1,
    zIndex: 2,
  },
  promoBannerTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 4,
  },
  promoBannerSubtitle: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    marginBottom: 12,
    lineHeight: 18,
  },
  promoBannerButton: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: "flex-start",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  promoBannerButtonText: {
    fontSize: 12,
    fontWeight: "800",
  },
  promoBannerIcon: {
    position: "absolute",
    right: 10,
    bottom: -15,
    transform: [{ rotate: "-15deg" }],
    zIndex: 1,
  },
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
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  seeMoreText: {
    color: COLORS.primaryLight,
    fontSize: 13,
    fontWeight: "600",
  },
  horizontalProductsRow: {
    paddingHorizontal: 16,
    gap: 12,
  },
  horizontalProductCard: {
    width: 140,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  horizontalProductImagePlaceholder: {
    height: 140,
    backgroundColor: COLORS.gray[100],
    alignItems: "center",
    justifyContent: "center",
  },
  horizontalProductImage: {
    height: 140,
    width: "100%",
    backgroundColor: COLORS.gray[100],
  },
  horizontalProductInfo: {
    padding: 10,
    gap: 4,
  },
  horizontalProductName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
    height: 32,
  },
  horizontalProductPrice: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "800",
  },
  recentSectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.gray[100],
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  productImagePlaceholder: {
    height: 150,
    backgroundColor: COLORS.gray[100],
    alignItems: "center",
    justifyContent: "center",
  },
  productImage: {
    height: 150,
    width: "100%",
    backgroundColor: COLORS.gray[100],
  },
  productInfo: {
    padding: 12,
    gap: 4,
  },
  productName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  productPrice: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: "800",
  },
  productSeller: {
    color: COLORS.textSecondary,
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
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: COLORS.primaryLight,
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

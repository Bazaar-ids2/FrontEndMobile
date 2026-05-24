import { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
  RefreshControl,
  TextInput,
} from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { getInitials, getErrorMessage } from "@utils/index";
import {
  getCategories,
  getFilteredProducts,
  searchProducts,
} from "@services/products";
import type { CategoryApi, ProductCardItem } from "@/types";
import { AnimatedPressable } from "@components/AnimatedPressable";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Badge } from "@components/Badge";
import { EmptyState } from "@components/EmptyState";
import { ScreenLoader } from "@components/ScreenLoader";
import Animated, { FadeInUp } from "react-native-reanimated";
import { COLORS } from "@constants/colors";
import { SPACING } from "@constants/spacing";
import { TEXT_STYLES } from "@constants/typography";

export const SearchScreen = () => {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const PRODUCTS_PAGE_SIZE = 50;
  const [query, setQuery] = useState("");
  const [lastSubmittedQuery, setLastSubmittedQuery] = useState("");
  const [lowPrice, setLowPrice] = useState("");
  const [highPrice, setHighPrice] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const [categories, setCategories] = useState<CategoryApi[]>([]);
  const [products, setProducts] = useState<ProductCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const { category, q } = useLocalSearchParams<{ category?: string; q?: string }>();
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() =>
    typeof category === "string" ? [category] : []
  );
  const [sortConfig, setSortConfig] = useState<{
    type?: "price" | "createdAt";
    desc?: boolean;
    label: string;
  }>({ label: "Ordenar" });
  const [isSortMenuVisible, setIsSortMenuVisible] = useState(false);
  const [isPricePanelVisible, setIsPricePanelVisible] = useState(false);
  const filtersScrollRef = useRef<ScrollView>(null);

  const hasAnyPriceFilter = lowPrice.trim() !== "" || highPrice.trim() !== "";
  const hasLowPrice = lowPrice.trim() !== "";
  const hasHighPrice = highPrice.trim() !== "";
  const priceButtonLabel = hasAnyPriceFilter
    ? `$${lowPrice || "0"} - $${highPrice || "∞"}`
    : "Precio";

  const loadCategories = useCallback(async () => {
    try {
      const categoriesResponse = await getCategories();
      setCategories(categoriesResponse);
    } catch {
      // If categories fail, product list can still work.
      setCategories([]);
    }
  }, []);

  const sanitizePriceInput = (value: string) => value.replace(/[^\d]/g, "");

  const parsePriceValue = (value: string) => {
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return undefined;
    }

    const parsedValue = Number(trimmedValue);
    return Number.isFinite(parsedValue) ? parsedValue : undefined;
  };

  const loadProducts = async (
    categoryFilter: string[],
    minPrice: number | undefined,
    maxPrice: number | undefined,
    page: number,
    searchQuery: string = "",
    sortType?: "price" | "createdAt",
    sortDesc?: boolean,
    isRefresh = false,
    append = false
  ) => {
    if (isRefresh) {
      setRefreshing(true);
      setIsLoadingMore(false);
    } else if (append) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const hasCategoryFilter = categoryFilter.length > 0;
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const hasSearchQuery = searchQuery.trim().length > 0;

      console.log(`[SearchScreen] Request: page=${page}, query="${searchQuery}", categories=[${categoryFilter}], priceRange=[${minPrice}-${maxPrice}], sort=${sortType}:${sortDesc}`);

      let productsResponse: ProductCardItem[];

      if (hasSearchQuery) {
        productsResponse = await searchProducts(searchQuery, page);
      } else {
        productsResponse = await getFilteredProducts({
          categoryIds: hasCategoryFilter ? categoryFilter : undefined,
          low: minPrice,
          high: maxPrice,
          page,
          type: sortType,
          desc: sortDesc,
        });
      }

      console.log(`[SearchScreen] Response: received ${productsResponse.length} items`);

      const hasMoreItems = productsResponse.length === PRODUCTS_PAGE_SIZE;
      setHasMore(hasMoreItems);

      if (append) {
        setProducts((prev) => [...prev, ...productsResponse]);
      } else {
        setProducts(productsResponse);
      }
    } catch (err) {
      setError(
        getErrorMessage(err, "No se pudieron cargar los productos. Intentá de nuevo.")
      );
      if (!append) {
        setProducts([]);
      }
    } finally {
      setIsLoading(false);
      setRefreshing(false);
      setIsLoadingMore(false);
    }
  };

  const handleSearch = () => {
    setLastSubmittedQuery(query);
    setCurrentPage(0);
    setHasMore(true);
    loadProducts(
      selectedCategories,
      parsePriceValue(lowPrice),
      parsePriceValue(highPrice),
      0,
      query,
      sortConfig.type,
      sortConfig.desc
    );
  };

  const handleEndReached = () => {
    if (!isLoadingMore && hasMore && !isLoading && !error) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      loadProducts(
        selectedCategories,
        parsePriceValue(lowPrice),
        parsePriceValue(highPrice),
        nextPage,
        lastSubmittedQuery,
        sortConfig.type,
        sortConfig.desc,
        false,
        true
      );
    }
  };

  const onRefresh = useCallback(async () => {
    setCurrentPage(0);
    setHasMore(true);
    await Promise.all([
      loadCategories(),
      loadProducts(
        selectedCategories,
        parsePriceValue(lowPrice),
        parsePriceValue(highPrice),
        0,
        lastSubmittedQuery,
        sortConfig.type,
        sortConfig.desc,
        true
      ),
    ]);
  }, [
    loadCategories,
    selectedCategories,
    lowPrice,
    highPrice,
    lastSubmittedQuery,
    sortConfig,
  ]);

  useEffect(() => {
    if (typeof category === "string") {
      setSelectedCategories([category]);
    }
  }, [category]);

  useEffect(() => {
    if (typeof q === "string") {
      setQuery(q);
      setLastSubmittedQuery(q);
    }
  }, [q]);

  useFocusEffect(
    useCallback(() => {
      void loadCategories();
    }, [loadCategories])
  );

  useEffect(() => {
    setCurrentPage(0);
    setHasMore(true);
    loadProducts(
      selectedCategories,
      parsePriceValue(lowPrice),
      parsePriceValue(highPrice),
      0,
      lastSubmittedQuery,
      sortConfig.type,
      sortConfig.desc
    );
  }, [
    selectedCategories,
    lowPrice,
    highPrice,
    lastSubmittedQuery,
    sortConfig,
  ]);


  useEffect(() => {
    if (query.trim() === "") {
      setLastSubmittedQuery("");
      setCurrentPage(0);
      setHasMore(true);
    }
  }, [query]);

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories((currentCategories) =>
      currentCategories.includes(categoryId)
        ? currentCategories.filter((id) => id !== categoryId)
        : [...currentCategories, categoryId]
    );
  };

  const orderedCategories = [
    ...categories.filter((cat) => selectedCategories.includes(String(cat.id))),
    ...categories.filter((cat) => !selectedCategories.includes(String(cat.id))),
  ];

  useEffect(() => {
    filtersScrollRef.current?.scrollTo({ x: 0, animated: true });
  }, [selectedCategories]);

  const clearPriceFilter = (setValue: (value: string) => void) => {
    setValue("");
  };

  const clearPriceFilters = () => {
    setLowPrice("");
    setHighPrice("");
  };

  const handleSortPress = () => {
    setIsPricePanelVisible(false);
    setIsSortMenuVisible((prev) => !prev);
  };

  const handlePricePanelPress = () => {
    setIsPricePanelVisible((prev) => !prev);
    setIsSortMenuVisible(false);
  };

  const clearSort = () => {
    setSortConfig({ label: "Ordenar" });
    setIsSortMenuVisible(false);
  };

  const handleSelectSort = (config: {
    type: "price" | "createdAt";
    desc: boolean;
    label: string;
  }) => {
    setSortConfig(config);
    setIsSortMenuVisible(false);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header con search */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <View style={styles.searchRow}>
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
            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={16} color={COLORS.gray[500]} />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar en Bazaar"
                placeholderTextColor={COLORS.gray[500]}
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => { setQuery(""); setLastSubmittedQuery(""); setCurrentPage(0); }}>
                  <Ionicons name="close-circle" size={16} color={COLORS.gray[500]} />
                </TouchableOpacity>
              )}
            </View>

            {isAuthenticated ? (
              <TouchableOpacity onPress={() => router.push("/notifications")}>
                <Ionicons name="notifications-outline" size={22} color={COLORS.white} />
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

      {/* Category filters */}
      <View style={styles.filtersContainer}>
        <ScrollView
          ref={filtersScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          <TouchableOpacity
            style={[
              styles.filterChip,
              selectedCategories.length === 0 && styles.filterChipActive,
            ]}
            onPress={() => setSelectedCategories([])}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedCategories.length === 0 && styles.filterChipTextActive,
              ]}
            >
              Todos
            </Text>
          </TouchableOpacity>
          {orderedCategories.map((cat) => (
            <TouchableOpacity
              key={String(cat.id)}
              style={[
                styles.filterChip,
                selectedCategories.includes(String(cat.id)) && styles.filterChipActive,
              ]}
              onPress={() => toggleCategory(String(cat.id))}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedCategories.includes(String(cat.id)) && styles.filterChipTextActive,
                ]}
              >
                {cat.title}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.priceFiltersContainer}>
        <View style={styles.priceFiltersRow}>
          <View style={styles.resultsCounterPill}>
            <Text style={styles.resultsCounter}>{products.length} resultados</Text>
          </View>

          <TouchableOpacity
            style={[
              styles.auxFilterButton,
              hasAnyPriceFilter && styles.auxFilterButtonActive,
            ]}
            activeOpacity={0.8}
            onPress={handlePricePanelPress}
          >
              <Ionicons
                name="funnel-outline"
                size={14}
                color={hasAnyPriceFilter ? COLORS.white : COLORS.primary}
              />
              <Text
                style={[
                  styles.auxFilterButtonText,
                  hasAnyPriceFilter && styles.auxFilterButtonTextActive,
                ]}
                numberOfLines={1}
              >
                {priceButtonLabel}
              </Text>
              {hasAnyPriceFilter ? (
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    clearPriceFilters();
                  }}
                  style={styles.auxFilterClearButton}
                >
                  <Ionicons name="close" size={14} color={COLORS.white} />
                </TouchableOpacity>
              ) : null}
            </TouchableOpacity>

            <View style={styles.sortWrapper}>
              <TouchableOpacity
                style={styles.sortButton}
                activeOpacity={0.8}
                onPress={handleSortPress}
              >
                <Text style={styles.sortButtonText}>{sortConfig.label}</Text>
                {sortConfig.type ? (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      clearSort();
                    }}
                    style={styles.sortClearButton}
                  >
                    <Ionicons name="close-circle" size={16} color={COLORS.primary} />
                  </TouchableOpacity>
                ) : (
                  <Ionicons name="chevron-down" size={14} color={COLORS.primary} />
                )}
              </TouchableOpacity>

              {isSortMenuVisible && (
                <View style={styles.sortMenu}>
                  <TouchableOpacity
                    style={styles.sortMenuItem}
                    onPress={() =>
                      handleSelectSort({
                        type: "price",
                        desc: true,
                        label: "Precio mayor",
                      })
                    }
                  >
                    <Text style={styles.sortMenuItemText}>Precio mayor a menor</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.sortMenuItem}
                    onPress={() =>
                      handleSelectSort({
                        type: "price",
                        desc: false,
                        label: "Precio menor",
                      })
                    }
                  >
                    <Text style={styles.sortMenuItemText}>Precio menor a mayor</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.sortMenuItem}
                    onPress={() =>
                      handleSelectSort({
                        type: "createdAt",
                        desc: true,
                        label: "Más recientes",
                      })
                    }
                  >
                    <Text style={styles.sortMenuItemText}>Más recientes</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.sortMenuItem, { borderBottomWidth: 0 }]}
                    onPress={() =>
                      handleSelectSort({
                        type: "createdAt",
                        desc: false,
                        label: "Más antiguos",
                      })
                    }
                  >
                    <Text style={styles.sortMenuItemText}>Más antiguos</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {isPricePanelVisible && (
            <View style={styles.pricePanel}>
              <View style={styles.pricePanelHeader}>
                <Text style={styles.pricePanelTitle}>Rango de precios</Text>
                <TouchableOpacity onPress={clearPriceFilters} disabled={!hasAnyPriceFilter}>
                  <Text
                    style={[
                      styles.pricePanelClear,
                      !hasAnyPriceFilter && styles.pricePanelClearDisabled,
                    ]}
                  >
                    Limpiar
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.priceInputsGroup}>
                <View style={styles.priceFieldBlock}>
                  <Text style={styles.priceFieldLabel}>Precio min.</Text>
                  <View
                    style={[
                      styles.priceInputShell,
                      hasLowPrice && styles.priceInputShellActive,
                    ]}
                  >
                    <Text style={[styles.priceCurrencyPrefix, hasLowPrice && styles.priceInputActive]}>$</Text>
                    <TextInput
                      style={[styles.priceInput, hasLowPrice && styles.priceInputActive]}
                      placeholder="0"
                      placeholderTextColor={COLORS.gray[400]}
                      value={lowPrice}
                      onChangeText={(value) => setLowPrice(sanitizePriceInput(value))}
                      keyboardType="numeric"
                      returnKeyType="done"
                      selectionColor={COLORS.primary}
                    />
                    {hasLowPrice ? (
                      <TouchableOpacity
                        style={styles.priceClearButton}
                        onPress={() => clearPriceFilter(setLowPrice)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="close" size={14} color={COLORS.primary} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>

                <View style={styles.priceFieldBlock}>
                  <Text style={styles.priceFieldLabel}>Precio max.</Text>
                  <View
                    style={[
                      styles.priceInputShell,
                      hasHighPrice && styles.priceInputShellActive,
                    ]}
                  >
                    <Text style={[styles.priceCurrencyPrefix, hasHighPrice && styles.priceInputActive]}>$</Text>
                    <TextInput
                      style={[styles.priceInput, hasHighPrice && styles.priceInputActive]}
                      placeholder="Sin limite"
                      placeholderTextColor={COLORS.gray[400]}
                      value={highPrice}
                      onChangeText={(value) => setHighPrice(sanitizePriceInput(value))}
                      keyboardType="numeric"
                      returnKeyType="done"
                      selectionColor={COLORS.primary}
                    />
                    {hasHighPrice ? (
                      <TouchableOpacity
                        style={styles.priceClearButton}
                        onPress={() => clearPriceFilter(setHighPrice)}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="close" size={14} color={COLORS.primary} />
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

      {/* Results */}
      <View style={styles.resultsContainer}>
        {isLoading ? (
          <ScreenLoader
            title="Cargando productos..."
            subtitle="Buscando los mejores resultados"
            icon="search-outline"
            style={{ minHeight: 300, flex: 0 }}
          />
        ) : error ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={onRefresh}
            >
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : products.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={48} color={COLORS.gray[200]} />
            <Text style={styles.emptyText}>
              {lastSubmittedQuery
                ? `No se encontraron productos para "${lastSubmittedQuery}"`
                : selectedCategories.length > 0 || hasAnyPriceFilter
                  ? "No se encontraron productos con los filtros seleccionados"
                  : "No se encontraron productos"}
            </Text>
          </View>
        ) : (
          <>
            <FlatList
              data={products}
              keyExtractor={(item) => String(item.id)}
              numColumns={2}
              columnWrapperStyle={styles.productsRow}
              contentContainerStyle={styles.productsList}
              showsVerticalScrollIndicator={false}
              style={styles.productsFlatList}
              scrollEnabled
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={[COLORS.primary]}
                  tintColor={COLORS.primary}
                />
              }
              onEndReached={handleEndReached}
              onEndReachedThreshold={0.3}
              ListFooterComponent={
                isLoadingMore ? (
                  <View style={styles.loadingMore}>
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  </View>
                ) : null
              }
              renderItem={({ item, index }) => (
                <Animated.View
                  entering={FadeInUp.delay(index * 50).duration(300)}
                  style={{ flex: 1 }}
                >
                  <AnimatedPressable style={styles.productCard} onPress={() => router.push(`/product/${item.id}`)}>
                    {item.image ? (
                      <Image source={{ uri: item.image }} style={styles.productImage} />
                    ) : (
                      <View style={styles.productImagePlaceholder}>
                        <Ionicons name="image-outline" size={32} color={COLORS.gray[200]} />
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
          </>
        )}
      </View>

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
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    height: "100%",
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
    backgroundColor: COLORS.warning,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: "700",
  },
  loginChip: {
    backgroundColor: 'rgba(255,255,255,0.2)',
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
  filtersContainer: {
    paddingTop: 6,
    paddingBottom: 15,
    paddingLeft: 16,
    backgroundColor: COLORS.primary,
  },
  filtersRow: {
    gap: 8,
    paddingRight: 16,
  },
  filterChip: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  filterChipActive: {
    backgroundColor: COLORS.warning,
    borderColor: COLORS.warning,
  },
  filterChipText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: COLORS.primaryDark,
  },
  priceFiltersContainer: {
    backgroundColor: COLORS.primaryContainer,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  priceFiltersRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "nowrap",
  },
  pricePanel: {
    padding: 12,
    backgroundColor: COLORS.gray[50],
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
  },
  pricePanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  pricePanelTitle: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: "700",
  },
  pricePanelClear: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  pricePanelClearDisabled: {
    color: COLORS.gray[400],
  },
  priceInputsGroup: {
    width: "100%",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 10,
    minWidth: 0,
  },
  priceFieldBlock: {
    width: "100%",
    gap: 6,
  },
  priceFieldLabel: {
    color: COLORS.primaryDark,
    fontSize: 12,
    fontWeight: "700",
    paddingLeft: 2,
  },
  priceInputShell: {
    width: "100%",
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 12,
    paddingRight: 8,
    minWidth: 0,
  },
  priceInputShellActive: {
    borderColor: COLORS.primary,
  },
  priceInput: {
    flex: 1,
    color: COLORS.gray[500],
    fontSize: 13,
    fontWeight: "500",
    minWidth: 0,
  },
  priceInputActive: {
    color: COLORS.primary,
  },
  priceCurrencyPrefix: {
    fontSize: 13,
    fontWeight: "600",
    marginRight: 4,
  },
  priceClearButton: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
  },
  priceSeparator: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: "600",
    width: 10,
    textAlign: "center",
  },
  priceMetaRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  resultsCounter: {
    color: COLORS.gray[400],
    fontSize: 13,
    fontWeight: "600",
    flexShrink: 0,
  },
  resultsCounterPill: {
    backgroundColor: COLORS.gray[100],
    borderColor: COLORS.gray[200],
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    width: "100%",
  },
  auxFilterButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    flex: 1,
    minHeight: 38,
  },
  auxFilterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  auxFilterButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  auxFilterButtonTextActive: {
    color: COLORS.white,
  },
  auxFilterClearButton: {
    paddingLeft: 2,
  },
  sortWrapper: {
    position: "relative",
    zIndex: 100,
  },
  sortButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    minHeight: 38,
  },
  sortButtonText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "600",
  },
  sortClearButton: {
    padding: 2,
  },
  sortMenu: {
    position: "absolute",
    top: "100%",
    right: 0,
    marginTop: 4,
    backgroundColor: COLORS.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    width: 180,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    overflow: "hidden",
  },
  sortMenuItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray[100],
  },
  sortMenuItemText: {
    fontSize: 13,
    color: COLORS.gray[700],
    fontWeight: "500",
  },
  resultsContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    backgroundColor: COLORS.transparent,
  },
  productsFlatList: {
    flex: 1,
  },
  productsList: {
    paddingBottom: 120,
  },
  productsRow: {
    gap: 12,
    marginBottom: 12,
  },
  productCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.gray[200],
    overflow: "hidden",
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  productImagePlaceholder: {
    height: 120,
    backgroundColor: COLORS.gray[100],
    alignItems: "center",
    justifyContent: "center",
  },
  productImage: {
    height: 120,
    width: "100%",
    backgroundColor: COLORS.gray[100],
  },
  productInfo: {
    padding: 10,
    gap: 3,
  },
  productName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  productPrice: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "700",
  },
  productSeller: {
    color: COLORS.gray[500],
    fontSize: 11,
    fontWeight: "400",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyText: {
    color: COLORS.gray[500],
    fontSize: 14,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 4,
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
  paginationControls: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 30,
    paddingTop: 4,
    paddingBottom: 6,
  },
  loadingMore: {
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  pageArrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.warningLight,
    backgroundColor: COLORS.warningLighter,
    alignItems: "center",
    justifyContent: "center",
  },
  pageArrowDisabled: {
    backgroundColor: COLORS.gray[100],
    borderColor: COLORS.gray[200],
  },
});

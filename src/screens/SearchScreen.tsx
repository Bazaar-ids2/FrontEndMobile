import { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";

// TODO: reemplazar con datos de la API
const CATEGORIES = [
  { id: "1", name: "Electrónica" },
  { id: "2", name: "Ropa" },
  { id: "3", name: "Hogar" },
  { id: "4", name: "Deportes" },
  { id: "5", name: "Libros" },
  { id: "6", name: "Juguetes" },
];

const MOCK_PRODUCTS = [
  { id: "1", name: "Auriculares Bluetooth", price: 15000, category: "1", seller: "TechStore" },
  { id: "2", name: "Remera Oversize", price: 8500, category: "2", seller: "ModaBA" },
  { id: "3", name: "Lámpara LED", price: 12000, category: "3", seller: "DecoHome" },
  { id: "4", name: "Zapatillas Running", price: 45000, category: "4", seller: "SportMax" },
  { id: "5", name: "Mochila Urbana", price: 2, seller: "UrbanGear" },
  { id: "6", name: "Teclado Mecánico", price: 35000, category: "1", seller: "TechStore" },
  { id: "7", name: "Jean Slim Fit", price: 18000, category: "2", seller: "ModaBA" },
  { id: "8", name: "Pelota de Fútbol", price: 9500, category: "4", seller: "SportMax" },
];

const getInitials = (fullName?: string) => {
  if (!fullName) return "US";

  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "US";

  const first = parts[0]?.charAt(0) ?? "";
  const second = (parts[1]?.charAt(0) ?? parts[0]?.charAt(1) ?? "") as string;

  return `${first}${second}`.toUpperCase();
};

export const SearchScreen = () => {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const { category } = useLocalSearchParams<{ category?: string }>();
  const [selectedCategory, setSelectedCategory] = useState(() =>
    typeof category === "string" ? category : "all"
  );

  useEffect(() => {
    if (typeof category === "string") {
      setSelectedCategory(category);
    }
  }, [category]);

  const filteredProducts = MOCK_PRODUCTS.filter((p) => {
    const matchesQuery =
      !query || p.name.toLowerCase().includes(query.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || p.category === selectedCategory;
    return matchesQuery && matchesCategory;
  });

  const PRODUCTS_PER_PAGE = 6;
  const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
  const safeCurrentPage = totalPages === 0 ? 0 : Math.min(currentPage, totalPages - 1);
  const startIndex = safeCurrentPage * PRODUCTS_PER_PAGE;
  const paginatedProducts = filteredProducts.slice(
    startIndex,
    startIndex + PRODUCTS_PER_PAGE
  );
  const canGoPrev = safeCurrentPage > 0;
  const canGoNext = safeCurrentPage < totalPages - 1;

  useEffect(() => {
    setCurrentPage(0);
  }, [query, selectedCategory]);

  useEffect(() => {
    if (currentPage !== safeCurrentPage) {
      setCurrentPage(safeCurrentPage);
    }
  }, [currentPage, safeCurrentPage]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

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

            <View style={styles.searchBar}>
              <Ionicons name="search-outline" size={16} color="#78716c" />
              <TextInput
                style={styles.searchInput}
                placeholder="Buscar en Bazaar"
                placeholderTextColor="#78716c"
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
              />
              {query.length > 0 && (
                <TouchableOpacity onPress={() => setQuery("")}>
                  <Ionicons name="close-circle" size={16} color="#78716c" />
                </TouchableOpacity>
              )}
            </View>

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

      {/* Category filters */}
      <View style={styles.filtersContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          <TouchableOpacity
            style={[
              styles.filterChip,
              selectedCategory === "all" && styles.filterChipActive,
            ]}
            onPress={() => setSelectedCategory("all")}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedCategory === "all" && styles.filterChipTextActive,
              ]}
            >
              Todos
            </Text>
          </TouchableOpacity>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.filterChip,
                selectedCategory === cat.id && styles.filterChipActive,
              ]}
              onPress={() => setSelectedCategory(cat.id)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedCategory === cat.id && styles.filterChipTextActive,
                ]}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Results */}
      <View style={styles.resultsContainer}>
        {filteredProducts.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={48} color="#d6d3d1" />
            <Text style={styles.emptyText}>No se encontraron productos</Text>
          </View>
        ) : (
          <>
            <FlatList
              data={paginatedProducts}
              keyExtractor={(item) => item.id}
              numColumns={2}
              columnWrapperStyle={styles.productsRow}
              contentContainerStyle={styles.productsList}
              showsVerticalScrollIndicator={false}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.productCard} activeOpacity={0.7} onPress={() => router.push(`/product/${item.id}`)}>
                  <View style={styles.productImagePlaceholder}>
                    <Ionicons name="image-outline" size={32} color="#d6d3d1" />
                  </View>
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
                </TouchableOpacity>
              )}
            />

            <View style={styles.paginationControls}>
              <TouchableOpacity
                style={[styles.pageArrow, !canGoPrev && styles.pageArrowDisabled]}
                onPress={() => canGoPrev && setCurrentPage((prev) => prev - 1)}
                disabled={!canGoPrev}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="chevron-back"
                  size={20}
                  color={canGoPrev ? "#7C2D12" : "#a8a29e"}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.pageArrow, !canGoNext && styles.pageArrowDisabled]}
                onPress={() => canGoNext && setCurrentPage((prev) => prev + 1)}
                disabled={!canGoNext}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={canGoNext ? "#7C2D12" : "#a8a29e"}
                />
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      <SafeAreaView edges={["bottom"]} style={styles.bottomSafeArea} />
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
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1c1917",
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
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitials: {
    color: "#7C2D12",
    fontSize: 12,
    fontWeight: "700",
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
  filtersContainer: {
    paddingTop: 6,
    paddingBottom: 15,
    paddingLeft: 16,
    backgroundColor: "#c2410c",
  },
  filtersRow: {
    gap: 8,
    paddingRight: 16,
  },
  filterChip: {
    backgroundColor: "#c2410c",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#e7e5e4",
  },
  filterChipActive: {
    backgroundColor: "#F59E0B",
    borderColor: "#F59E0B",
  },
  filterChipText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: "#7C2D12",
  },
  resultsContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
  },
  productsList: {
    paddingBottom: 20,
  },
  productsRow: {
    gap: 12,
    marginBottom: 12,
  },
  productCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    flex: 1,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    overflow: "hidden",
  },
  productImagePlaceholder: {
    height: 120,
    backgroundColor: "#f5f5f4",
    alignItems: "center",
    justifyContent: "center",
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
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyText: {
    color: "#78716c",
    fontSize: 14,
  },
  paginationControls: {
    marginTop: "auto",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    paddingTop: 3,
    paddingBottom: 2,
    transform: [{ translateY: 8 }],
  },
  pageArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#fed7aa",
    backgroundColor: "#ffedd5",
    alignItems: "center",
    justifyContent: "center",
  },
  pageArrowDisabled: {
    backgroundColor: "#f5f5f4",
    borderColor: "#e7e5e4",
  },
  bottomSafeArea: {
    backgroundColor: "#fef3c7",
  },
});

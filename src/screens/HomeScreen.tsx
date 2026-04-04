import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";

// TODO: reemplazar con datos de la API
const MOCK_CATEGORIES = [
  { id: "1", name: "Electrónica", icon: "laptop-outline" as const },
  { id: "2", name: "Ropa", icon: "shirt-outline" as const },
  { id: "3", name: "Hogar", icon: "home-outline" as const },
  { id: "4", name: "Deportes", icon: "football-outline" as const },
  { id: "5", name: "Libros", icon: "book-outline" as const },
  { id: "6", name: "Juguetes", icon: "game-controller-outline" as const },
];

const MOCK_PRODUCTS = [
  { id: "1", name: "Auriculares Bluetooth", price: 15000, image: null, seller: "TechStore" },
  { id: "2", name: "Remera Oversize", price: 8500, image: null, seller: "ModaBA" },
  { id: "3", name: "Lámpara LED", price: 12000, image: null, seller: "DecoHome" },
  { id: "4", name: "Zapatillas Running", price: 45000, image: null, seller: "SportMax" },
  { id: "5", name: "Mochila Urbana", price: 22000, image: null, seller: "UrbanGear" },
  { id: "6", name: "Teclado Mecánico", price: 35000, image: null, seller: "TechStore" },
  { id: "7", name: "Freidora de aire", price: 100000, image: null, seller: "TechStore" },
  { id: "8", name: "Zapatillas deportivas", price: 83000, image: null, seller: "TechStore" },
];

const MOCK_RECOMMENDED_PRODUCTS = [
  { id: "9", name: "Smartwatch Pro", price: 78000, image: null, seller: "TechStore" },
  { id: "10", name: "Campera Rompeviento", price: 68000, image: null, seller: "ModaBA" },
  { id: "11", name: "Silla Gamer", price: 145000, image: null, seller: "UrbanGear" },
  { id: "12", name: "Cafetera Express", price: 96000, image: null, seller: "DecoHome" },
  { id: "13", name: "Bicicleta Urbana", price: 210000, image: null, seller: "SportMax" },
];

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
      >
        {/* Categories */}
        <View style={styles.categoriesSection}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesRow}
          >
            {MOCK_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={styles.categoryChip}
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/search",
                    params: { category: cat.id },
                  })
                }
              >
                <Text style={styles.categoryText}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {isAuthenticated ? (
          <View style={styles.recommendedSection}>
            <Text style={styles.recommendedTitle}>Recomendados para vos</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recommendedRow}
            >
              {MOCK_RECOMMENDED_PRODUCTS.map((product) => (
                <TouchableOpacity
                  key={product.id}
                  style={styles.recommendedCard}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/product/${product.id}`)}
                >
                  <View style={styles.recommendedImagePlaceholder}>
                    <Ionicons name="image-outline" size={28} color="#d6d3d1" />
                  </View>
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={1}>
                      {product.name}
                    </Text>
                    <Text style={styles.productPrice}>
                      ${product.price.toLocaleString("es-AR")}
                    </Text>
                    <Text style={styles.productSeller} numberOfLines={1}>
                      {product.seller}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Recent products */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recién publicados</Text>
          <View style={styles.productsGrid}>
            {MOCK_PRODUCTS.map((product) => (
              <TouchableOpacity
                key={product.id}
                style={styles.productCard}
                activeOpacity={0.7}
                onPress={() => router.push(`/product/${product.id}`)}
              >
                <View style={styles.productImagePlaceholder}>
                  <Ionicons name="image-outline" size={32} color="#d6d3d1" />
                </View>
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={1}>
                    {product.name}
                  </Text>
                  <Text style={styles.productPrice}>
                    ${product.price.toLocaleString("es-AR")}
                  </Text>
                  <Text style={styles.productSeller} numberOfLines={1}>
                    {product.seller}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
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
  recommendedSection: {
    marginTop: 16,
    paddingLeft: 16,
  },
  recommendedTitle: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 12,
  },
  recommendedRow: {
    gap: 12,
    paddingRight: 16,
  },
  recommendedCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    width: 170,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    overflow: "hidden",
  },
  recommendedImagePlaceholder: {
    height: 104,
    backgroundColor: "#f5f5f4",
    alignItems: "center",
    justifyContent: "center",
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
  productCard: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    width: "48%",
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
});

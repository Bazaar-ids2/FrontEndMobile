import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

// TODO: reemplazar con datos de la API
const CATEGORIES = [
  { id: "all", name: "Todos" },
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

export const SearchScreen = () => {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const filteredProducts = MOCK_PRODUCTS.filter((p) => {
    const matchesQuery =
      !query || p.name.toLowerCase().includes(query.toLowerCase());
    const matchesCategory =
      selectedCategory === "all" || p.category === selectedCategory;
    return matchesQuery && matchesCategory;
  });

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header con search */}
      <View style={styles.header}>
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={16} color="#78716c" />
            <TextInput
              style={styles.searchInput}
              placeholder="¿Qué estás buscando?"
              placeholderTextColor="#78716c"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery("")}>
                <Ionicons name="close-circle" size={18} color="#78716c" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Category filters */}
      <View style={styles.filtersContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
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
      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.productsRow}
        contentContainerStyle={styles.productsList}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="search-outline" size={48} color="#d6d3d1" />
            <Text style={styles.emptyText}>No se encontraron productos</Text>
          </View>
        }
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fef3c7",
  },
  header: {
    backgroundColor: "#c2410c",
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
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
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1c1917",
    height: "100%",
  },
  filtersContainer: {
    backgroundColor: "#fef3c7",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
  },
  filtersRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#e7e5e4",
  },
  filterChipActive: {
    backgroundColor: "#c2410c",
    borderColor: "#c2410c",
  },
  filterChipText: {
    color: "#1c1917",
    fontSize: 12,
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  productsList: {
    padding: 16,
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
});

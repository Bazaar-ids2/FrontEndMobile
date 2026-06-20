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
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { formatPrice } from "@utils/index";

// TODO: reemplazar con datos de la API
const MOCK_LISTING = {
  id: "1",
  name: "Zapatillas Nike Sb Malor Te Para Hombre Marrón\n201",
  price: 169999,
  stock: 201,
  description:
    "¡Rompe estas zapatillas! Diseñado para patinadores principiantes, los SB Malor están hechos para soportar largas horas de práctica mientras perfeccionas tus habilidades. Las capas de gamuza y lona ayudan a hacer que sean duraderos y la suela combina un patrón de espiguilla con el patrón circular de los Air Force 1 para ayudar a resaltar tanto el agarre como el movimiento. Póntelos, los Malor están listos para que los destroces.",
  category: "Moda",
  seller: {
    name: "Nike",
    avatar: null,
  },
  images: [null, null, null, null, null, null, null, null, null],
};

export const ListingDetailScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [currentImageIndex] = useState(0);

  // TODO: fetch publicación por id desde la API
  const listing = { ...MOCK_LISTING, id: id ?? MOCK_LISTING.id };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Detalle de publicación</Text>
          <TouchableOpacity
            style={styles.editChip}
            onPress={() => router.push(`/edit-listing/${listing.id}`)}
          >
            <Text style={styles.editChipText}>Editar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Product name (above image, matching Figma layout) */}
        <View style={styles.section}>
          <Text style={styles.productName}>{listing.name}</Text>
        </View>

        {/* Image */}
        <View style={styles.imageContainer}>
          <View style={styles.imagePlaceholder}>
            <Ionicons name="image-outline" size={64} color={COLORS.gray[400]} />
          </View>
          <View style={styles.imageCounter}>
            <Text style={styles.imageCounterText}>
              {currentImageIndex + 1}/{listing.images.length}
            </Text>
          </View>
        </View>

        {/* Price and stock */}
        <View style={styles.section}>
          <Text style={styles.productPrice}>
            {formatPrice(listing.price)}
          </Text>
          <Text style={styles.stockText}>
            Stock disponible: {listing.stock}
          </Text>
        </View>

        <View style={styles.divider} />

        {/* Seller */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Vendedor</Text>
          <View style={styles.sellerRow}>
            <View style={styles.sellerAvatar}>
              <Ionicons name="person-outline" size={16} color={COLORS.textSecondary} />
            </View>
            <Text style={styles.sellerName}>{listing.seller.name}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Descripción</Text>
          <Text style={styles.descriptionText}>{listing.description}</Text>
        </View>

        <View style={styles.divider} />

        {/* Category */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Categoría</Text>
          <Text style={styles.categoryText}>{listing.category}</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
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
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: 12,
    paddingBottom: 16,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  editChip: {
    backgroundColor: "rgba(254, 243, 199, 0.31)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  editChipText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "400",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  imageContainer: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.outlineVariant,
    position: "relative",
  },
  imagePlaceholder: {
    height: 207,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.gray[100],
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
  section: {
    paddingHorizontal: 15,
    paddingVertical: 14,
  },
  productName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: -0.3,
    lineHeight: 19,
  },
  productPrice: {
    color: COLORS.textPrimary,
    fontSize: 24,
    fontWeight: "400",
    letterSpacing: -0.48,
    lineHeight: 29,
  },
  stockText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: "400",
    letterSpacing: -0.24,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.gray[200],
  },
  sectionLabel: {
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.gray[200],
    alignItems: "center",
    justifyContent: "center",
  },
  sellerName: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: -0.28,
  },
  descriptionText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: "400",
    letterSpacing: -0.21,
    lineHeight: 17,
  },
  categoryText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: "400",
    letterSpacing: -0.28,
  },
});

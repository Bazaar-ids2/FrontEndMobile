import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { getPublicProfile } from "@services/users";
import { PublicUserResponse, ProductCardItem } from "@/types";
import { getProductsBySeller } from "@services/products";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useAppAlert } from "@context/AppAlertContext";
import { useAuth } from "@context/AuthContext";
import { getInitials, getErrorMessage , formatPrice} from "@utils/index";
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { FadeInImage } from "@components/index";
import { SPACING } from "@constants/spacing";
import { ScreenLoader } from "@components/ScreenLoader";

export const PublicProfileScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { showAlert } = useAppAlert();
  const { user } = useAuth();
  const { width } = useWindowDimensions();

  const [profile, setProfile] = useState<PublicUserResponse | null>(null);
  const [products, setProducts] = useState<ProductCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isOwnProfile = user && id && String(user.id) === String(id);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [profileData, productsData] = await Promise.all([
        getPublicProfile(id!),
        getProductsBySeller(Number(id)),
      ]);
      setProfile(profileData);
      setProducts(productsData);
    } catch (error) {
      showAlert({
        type: "error",
        title: "No se pudo cargar",
        message: getErrorMessage(error, "No se pudo cargar el perfil. Intentá de nuevo."),
      });
      router.back();
    } finally {
      setIsLoading(false);
    }
  }, [id, showAlert, router]);

  useEffect(() => {
    if (id) loadData();
  }, [id, loadData]);

  if (isLoading) {
    return (
      <ScreenLoader
        title="Cargando perfil..."
        subtitle="Obteniendo publicaciones del vendedor"
        icon="person-outline"
      />
    );
  }

  if (!profile) return null;

  const initials = getInitials(profile.name);
  const cardWidth = (width - SPACING[4] * 2 - SPACING[3]) / 2;

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[]}
      >
        {/* ── Hero Banner ── */}
        <View style={styles.heroBanner}>
          <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
            {/* Nav row */}
            <View style={styles.navRow}>
              <TouchableOpacity style={styles.navBack} onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={22} color={COLORS.white} />
              </TouchableOpacity>
              {isOwnProfile && (
                <TouchableOpacity
                  style={styles.navAction}
                  onPress={() => router.push("/edit-profile")}
                >
                  <Ionicons name="create-outline" size={20} color={COLORS.white} />
                </TouchableOpacity>
              )}
            </View>
          </SafeAreaView>

          {/* Avatar + info */}
          <Animated.View entering={FadeInDown.duration(450)} style={styles.heroContent}>
            {/* Avatar */}
            <View style={styles.avatarRing}>
              <View style={styles.avatar}>
                {profile.profile_picture_url ? (
                  <FadeInImage source={{ uri: profile.profile_picture_url }} style={styles.avatarImage} />
                ) : (
                  <Text style={styles.avatarText}>{initials}</Text>
                )}
              </View>
            </View>

            <Text style={styles.profileName}>{profile.name}</Text>

            {profile.description ? (
              <Text style={styles.profileBio}>{profile.description}</Text>
            ) : null}

            {/* Stats pill */}
            <View style={styles.statsPill}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{products.length}</Text>
                <Text style={styles.statLabel}>
                  {products.length === 1 ? "Publicación" : "Publicaciones"}
                </Text>
              </View>
            </View>
          </Animated.View>
        </View>

        {/* ── Products section ── */}
        <View style={styles.productsSection}>
          <Animated.View entering={FadeInUp.delay(200).duration(400)} style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {isOwnProfile ? "Mis productos" : "Productos en venta"}
            </Text>
            {products.length > 0 && (
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{products.length}</Text>
              </View>
            )}
          </Animated.View>

          {products.length === 0 ? (
            <Animated.View entering={FadeInUp.delay(300).duration(400)} style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="basket-outline" size={40} color={COLORS.primary} />
              </View>
              <Text style={styles.emptyTitle}>Sin publicaciones aún</Text>
              <Text style={styles.emptySubtitle}>
                {isOwnProfile
                  ? "¡Publicá tu primer producto!"
                  : "Este vendedor no tiene productos activos."}
              </Text>
              {isOwnProfile && (
                <TouchableOpacity
                  style={styles.emptyAction}
                  onPress={() => router.push("/new-listing")}
                >
                  <Ionicons name="add" size={16} color={COLORS.white} />
                  <Text style={styles.emptyActionText}>Publicar producto</Text>
                </TouchableOpacity>
              )}
            </Animated.View>
          ) : (
            <View style={styles.productsGrid}>
              {products.map((item, index) => (
                <Animated.View
                  key={item.id}
                  entering={FadeInUp.delay(250 + index * 40).duration(350)}
                  style={[styles.productCard, { width: cardWidth }]}
                >
                  <TouchableOpacity
                    activeOpacity={0.88}
                    onPress={() => router.push(`/product/${item.id}`)}
                  >
                    <View style={styles.productImageContainer}>
                      {item.image ? (
                        <FadeInImage source={{ uri: item.image }} style={styles.productImage} />
                      ) : (
                        <View style={styles.productImagePlaceholder}>
                          <Ionicons name="image-outline" size={32} color={COLORS.gray[300]} />
                        </View>
                      )}
                      {/* Price badge */}
                      <View style={styles.priceBadge}>
                        <Text style={styles.priceBadgeText}>
                          {formatPrice(item.price)}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.productInfo}>
                      <Text style={styles.productName} numberOfLines={2}>
                        {item.name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryContainer,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.primaryContainer,
    gap: 16,
  },
  loadingText: {
    color: COLORS.gray[500],
    fontSize: 15,
    fontWeight: "500",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },

  // ── Hero ─────────────────────────────────────────────────────────────────
  heroBanner: {
    backgroundColor: COLORS.primary,
    paddingBottom: 36,
  },
  topSafeArea: {
    backgroundColor: "transparent",
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  navBack: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  navAction: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroContent: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  avatarRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  avatar: {
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: COLORS.warningLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 94,
    height: 94,
    borderRadius: 47,
  },
  avatarText: {
    color: COLORS.primaryDarker,
    fontSize: 30,
    fontWeight: "800",
  },
  profileName: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginBottom: 6,
    textAlign: "center",
  },
  profileBio: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    paddingHorizontal: 24,
    marginBottom: 18,
  },
  statsPill: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 24,
    paddingVertical: 10,
    flexDirection: "row",
    gap: 28,
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  statLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    fontWeight: "500",
    marginTop: 1,
  },

  // ── Products ──────────────────────────────────────────────────────────────
  productsSection: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.gray[900],
    letterSpacing: -0.4,
  },
  countBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 24,
    alignItems: "center",
  },
  countBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "700",
  },
  productsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: SPACING[3],
  },
  productCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  productImageContainer: {
    aspectRatio: 1,
    backgroundColor: COLORS.gray[50],
    position: "relative",
    overflow: "hidden",
  },
  productImage: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  productImagePlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.gray[100],
  },
  priceBadge: {
    position: "absolute",
    bottom: 8,
    left: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  priceBadgeText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
  },
  productInfo: {
    padding: 10,
  },
  productName: {
    fontSize: 13,
    color: COLORS.gray[800],
    lineHeight: 18,
    fontWeight: "500",
  },

  // ── Empty ────────────────────────────────────────────────────────────────
  emptyState: {
    alignItems: "center",
    paddingVertical: 50,
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primaryContainer,
    borderWidth: 1,
    borderColor: "rgba(194,65,12,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.gray[800],
    letterSpacing: -0.3,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.gray[500],
    textAlign: "center",
    lineHeight: 20,
  },
  emptyAction: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyActionText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "700",
  },
});

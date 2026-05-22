import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { getPublicProfile } from "@services/users";
import { PublicUserResponse, ProductCardItem } from "@/types";
import { getProductsBySeller } from "@services/products";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAppAlert } from "@context/AppAlertContext";
import { useAuth } from "@context/AuthContext";
import { getInitials, getErrorMessage } from "@utils/index";

export const PublicProfileScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { showAlert } = useAppAlert();
  const { user } = useAuth();
  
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
    } catch (error: unknown) {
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
    if (id) {
      loadData();
    }
  }, [id, loadData]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#c2410c" />
      </View>
    );
  }

  if (!profile) return null;

  const initials = getInitials(profile.name);

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header + Profile hero */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBack}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {isOwnProfile ? "Mi perfil público" : "Perfil de vendedor"}
          </Text>
          {isOwnProfile ? (
            <TouchableOpacity
              onPress={() => router.push("/edit-profile")}
            >
              <Ionicons name="create-outline" size={22} color="#ffffff" />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 22 }} />
          )}
        </View>

        <Animated.View
          entering={FadeInDown.duration(400)}
          style={styles.profileHero}
        >
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              {profile.profile_picture_url ? (
                <Image source={{ uri: profile.profile_picture_url }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
            </View>
          </View>
          <Text style={styles.profileName}>{profile.name}</Text>
          {profile.description ? (
            <Text style={styles.profileBio}>{profile.description}</Text>
          ) : null}
        </Animated.View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Productos en venta ({products.length})</Text>
        </View>

        {products.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="basket-outline" size={48} color="#d6d3d1" />
            <Text style={styles.emptyStateText}>Este usuario no tiene productos publicados.</Text>
          </View>
        ) : (
          <View style={styles.productsGrid}>
            {products.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.productCard}
                onPress={() => router.push(`/product/${item.id}`)}
              >
                <View style={styles.productImageContainer}>
                  {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.productImage} />
                  ) : (
                    <Ionicons name="image-outline" size={32} color="#d6d3d1" />
                  )}
                </View>
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
                  <Text style={styles.productPrice}>${item.price.toLocaleString()}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fef3c7",
  },
  topSafeArea: {
    backgroundColor: "#c2410c",
  },
  header: {
    paddingTop: 12,
    paddingBottom: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerBack: {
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
  profileHero: {
    alignItems: "center",
    paddingTop: 16,
    paddingBottom: 24,
  },
  avatarRing: {
    width: 94,
    height: 94,
    borderRadius: 47,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "#f59e0b",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarImage: {
    width: 86,
    height: 86,
    borderRadius: 43,
  },
  avatarText: {
    color: "#7c2d12",
    fontSize: 28,
    fontWeight: "700",
  },
  profileName: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
  },
  profileBio: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "400",
    textAlign: "center",
    paddingHorizontal: 40,
    opacity: 0.9,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: "#fafaf9",
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1c1917",
  },
  productsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 8,
  },
  productCard: {
    width: "50%",
    padding: 8,
  },
  productImageContainer: {
    aspectRatio: 1,
    backgroundColor: "#f5f5f4",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  productInfo: {
    marginTop: 8,
    paddingHorizontal: 4,
  },
  productName: {
    fontSize: 14,
    color: "#44403c",
    lineHeight: 18,
    height: 36,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: "700",
    color: "#c2410c",
    marginTop: 4,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyStateText: {
    marginTop: 12,
    fontSize: 14,
    color: "#78716c",
    textAlign: "center",
  },
});

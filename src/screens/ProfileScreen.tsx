import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import Animated, { FadeInDown, FadeIn } from "react-native-reanimated";
import { AnimatedPressable } from "@components/AnimatedPressable";

interface Listing {
  id: string;
  name: string;
  price: number;
  stock: number;
  image: string | null;
}

const LOW_STOCK_THRESHOLD = 5;

// TODO: reemplazar con datos de la API
const MOCK_PROFILE = {
  name: "Juan García",
  initials: "JG",
  bio: "Vendo auriculares y anteojos",
};

const MOCK_LISTINGS: Listing[] = [
  { id: "1", name: "AirPods Pro 3ra Gen", price: 260999, stock: 156, image: null },
  { id: "2", name: "Anteojos De Lectura B+d Smart...", price: 49900, stock: 3, image: null },
];

export const ProfileScreen = () => {
  const router = useRouter();
  const { logout, user } = useAuth();

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "??";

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
          <Text style={styles.headerTitle}>Mi perfil</Text>
          <TouchableOpacity style={styles.headerBell} onPress={() => router.push("/notifications")}>
            <Ionicons
              name="notifications-outline"
              size={22}
              color="#fef3c7"
            />
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>3</Text>
            </View>
          </TouchableOpacity>
        </View>

        <Animated.View
          entering={FadeInDown.duration(400)}
          style={styles.profileHero}
        >
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{userInitials}</Text>
            </View>
          </View>
          <Text style={styles.profileName}>{user?.name || 'Usuario'}</Text>
          <Text style={styles.profileBio}>{user?.email}</Text>
        </Animated.View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Mis publicaciones */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mis publicaciones</Text>

          {MOCK_LISTINGS.map((listing, index) => {
            const isLowStock = listing.stock <= LOW_STOCK_THRESHOLD;
            return (
              <View key={listing.id}>
                <TouchableOpacity
                  style={styles.listingRow}
                  activeOpacity={0.7}
                  onPress={() => router.push(`/listing-detail/${listing.id}`)}
                >
                  <View style={styles.listingImage}>
                    <Ionicons name="image-outline" size={28} color="#d6d3d1" />
                  </View>

                  <View style={styles.listingInfo}>
                    <Text style={styles.listingName} numberOfLines={1}>
                      {listing.name}
                    </Text>
                    <Text style={styles.listingPrice}>
                      ${listing.price.toLocaleString("es-AR")}
                    </Text>
                    <View style={styles.stockRow}>
                      {isLowStock && (
                        <Text style={styles.stockWarning}>⚠ </Text>
                      )}
                      <Text
                        style={[
                          styles.stockText,
                          isLowStock && styles.stockTextLow,
                        ]}
                      >
                        Stock: {listing.stock}
                      </Text>
                    </View>
                  </View>

                  <Ionicons name="chevron-forward" size={16} color="#78716c" />
                </TouchableOpacity>
                {index < MOCK_LISTINGS.length - 1 && (
                  <View style={styles.divider} />
                )}
              </View>
            );
          })}

          <TouchableOpacity
            style={styles.verTodo}
            onPress={() => router.push("/my-listings")}
          >
            <Text style={styles.verTodoText}>Ver todo</Text>
          </TouchableOpacity>
        </View>

        <Animated.View entering={FadeIn.delay(200).duration(350)}>
          <View style={styles.dividerFull} />

          {/* Mi Wishlist */}
          <AnimatedPressable
            style={styles.menuItem}
            onPress={() => router.push("/wishlist")}
          >
            <View style={styles.menuItemIcon}>
              <Ionicons name="heart-outline" size={20} color="#c2410c" />
            </View>
            <Text style={styles.menuItemText}>Mi Wishlist</Text>
            <Ionicons name="chevron-forward" size={16} color="#a8a29e" />
          </AnimatedPressable>

          <View style={styles.dividerFull} />

          {/* Editar perfil */}
          <AnimatedPressable
            style={styles.menuItem}
            onPress={() => router.push("/edit-profile")}
          >
            <View style={styles.menuItemIcon}>
              <Ionicons name="create-outline" size={20} color="#c2410c" />
            </View>
            <Text style={styles.menuItemText}>Editar perfil</Text>
            <Ionicons name="chevron-forward" size={16} color="#a8a29e" />
          </AnimatedPressable>

          <View style={styles.dividerFull} />

          {/* Cerrar sesión */}
          <AnimatedPressable
            style={styles.menuItem}
            onPress={handleLogout}
          >
            <View style={styles.menuItemIconDanger}>
              <Ionicons name="log-out-outline" size={20} color="#b91c1c" />
            </View>
            <Text style={styles.menuItemTextDanger}>Cerrar sesión</Text>
          </AnimatedPressable>
        </Animated.View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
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
  headerBell: {
    position: "relative",
  },
  bellBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#F59E0B",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "700",
  },
  profileHero: {
    backgroundColor: "#c2410c",
    alignItems: "center",
    paddingTop: 16,
    paddingBottom: 24,
  },
  avatar: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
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
  avatarText: {
    color: "#c2410c",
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
    color: "#fed7aa",
    fontSize: 14,
    fontWeight: "400",
  },
  scroll: {
    flex: 1,
    backgroundColor: "#fef3c7",
  },
  scrollContent: {
    backgroundColor: "#fef3c7",
    flexGrow: 1,
    paddingBottom: 20,
  },
  section: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    paddingTop: 16,
    paddingBottom: 4,
  },
  sectionTitle: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 10,
  },
  listingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  listingImage: {
    width: 72,
    height: 72,
    backgroundColor: "#f5f5f4",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
  },
  listingInfo: {
    flex: 1,
    gap: 2,
  },
  listingName: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "400",
  },
  listingPrice: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "700",
  },
  stockRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  stockWarning: {
    color: "#d97706",
    fontSize: 12,
  },
  stockText: {
    color: "#2e7820",
    fontSize: 12,
    fontWeight: "500",
  },
  stockTextLow: {
    color: "#d97706",
  },
  divider: {
    height: 1,
    backgroundColor: "#e7e5e4",
  },
  dividerFull: {
    height: 1,
    backgroundColor: "#e7e5e4",
  },
  verTodo: {
    alignItems: "center",
    paddingVertical: 14,
  },
  verTodoText: {
    color: "#c2410c",
    fontSize: 13,
    fontWeight: "500",
  },
  menuItem: {
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  menuItemIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#fff7ed",
    alignItems: "center",
    justifyContent: "center",
  },
  menuItemIconDanger: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#fee2e2",
    alignItems: "center",
    justifyContent: "center",
  },
  menuItemText: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "500",
    flex: 1,
  },
  menuItemTextDanger: {
    color: "#b91c1c",
    fontSize: 15,
    fontWeight: "500",
    flex: 1,
  },
  bottomSpacer: {
    height: 60,
    backgroundColor: "#fef3c7",
  },
});

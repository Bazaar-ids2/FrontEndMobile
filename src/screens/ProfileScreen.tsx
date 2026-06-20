import { useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { getInitials } from "@utils/index";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { AnimatedPressable, NotificationBell, FadeInImage, BackButton } from "@components/index";
import { ThemeSelector } from "@components/ThemeSelector";
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";

export const ProfileScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const router = useRouter();
  const { logout, user, refreshUser } = useAuth();
  const displayName = (user?.name && user.name.trim()) ? user.name : (user?.email ?? "Usuario");
  const displayEmail = user?.email ?? "";
  const displayDescription = user?.description ?? "";
  const profilePicture = user?.profile_picture_url;
  const initials = getInitials(displayName);

  useFocusEffect(
    useCallback(() => {
      refreshUser();
    }, [refreshUser])
  );

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Fixed top bar */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.headerRow}>
          <BackButton />
          <Text style={styles.headerTitle}>Mi perfil</Text>
          <NotificationBell color="#fef3c7" />
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero (scrolls with the content so it slides under the top bar) */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.profileHero}>
          {/* Avatar */}
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              {profilePicture ? (
                <FadeInImage source={{ uri: profilePicture }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
            </View>
          </View>

          <Text style={styles.profileName}>{displayName}</Text>
          {displayEmail ? <Text style={styles.profileEmail}>{displayEmail}</Text> : null}
          {displayDescription ? (
            <Text style={styles.profileBio} numberOfLines={2}>{displayDescription}</Text>
          ) : null}

          {/* "Ver mi perfil público" inline button */}
          <TouchableOpacity
            style={styles.publicProfileBtn}
            activeOpacity={0.8}
            onPress={() => user?.id && router.push(`/user/${user.id}`)}
          >
            <Ionicons name="person-circle-outline" size={15} color={COLORS.white} />
            <Text style={styles.publicProfileBtnText}>Ver mi perfil público</Text>
            <Ionicons name="arrow-forward" size={13} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </Animated.View>

        <View style={styles.menuArea}>
        {/* Group 0: Apariencia (tema claro / oscuro / sistema) */}
        <Animated.View entering={FadeInUp.delay(80).duration(350)}>
          <Text style={styles.groupLabel}>Apariencia</Text>
          <View style={styles.menuGroup}>
            <View style={styles.appearanceWrap}>
              <Text style={styles.appearanceHint}>
                Elegí cómo se ve la app. "Sistema" sigue el tema de tu celular.
              </Text>
              <ThemeSelector />
            </View>
          </View>
        </Animated.View>

        {/* Group 1: Actividad */}
        <Animated.View entering={FadeInUp.delay(100).duration(350)}>
          <Text style={styles.groupLabel}>Actividad</Text>
          <View style={styles.menuGroup}>
            <AnimatedPressable style={styles.menuItem} onPress={() => router.push("/my-listings")}>
              <View style={styles.menuItemIcon}>
                <Ionicons name="pricetag-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.menuItemText}>Mis publicaciones</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.gray[300]} />
            </AnimatedPressable>

            <View style={styles.menuDivider} />

            <AnimatedPressable style={styles.menuItem} onPress={() => router.push("/wishlist")}>
              <View style={styles.menuItemIcon}>
                <Ionicons name="heart-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.menuItemText}>Lista de deseos</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.gray[300]} />
            </AnimatedPressable>

            <View style={styles.menuDivider} />

            <AnimatedPressable style={styles.menuItem} onPress={() => router.push("/vouchers")}>
              <View style={styles.menuItemIcon}>
                <Ionicons name="ticket-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.menuItemText}>Mis cupones</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.gray[300]} />
            </AnimatedPressable>
          </View>
        </Animated.View>

        {/* Group 2: Cuenta */}
        <Animated.View entering={FadeInUp.delay(180).duration(350)}>
          <Text style={styles.groupLabel}>Cuenta</Text>
          <View style={styles.menuGroup}>
            <AnimatedPressable style={styles.menuItem} onPress={() => router.push("/edit-profile")}>
              <View style={styles.menuItemIcon}>
                <Ionicons name="create-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.menuItemText}>Editar perfil</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.gray[300]} />
            </AnimatedPressable>

            <View style={styles.menuDivider} />

            <AnimatedPressable
              style={styles.menuItem}
              onPress={() => user?.id && router.push(`/user/${user.id}`)}
            >
              <View style={styles.menuItemIcon}>
                <Ionicons name="person-circle-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.menuItemText}>Ver perfil público</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.gray[300]} />
            </AnimatedPressable>

            <View style={styles.menuDivider} />

            <AnimatedPressable style={styles.menuItem} onPress={() => router.push("/security")}>
              <View style={styles.menuItemIcon}>
                <Ionicons name="lock-closed-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.menuItemText}>Seguridad y PIN</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.gray[300]} />
            </AnimatedPressable>
          </View>
        </Animated.View>

        {/* Group 3: Sesión */}
        <Animated.View entering={FadeInUp.delay(240).duration(350)}>
          <View style={styles.menuGroup}>
            <AnimatedPressable style={styles.menuItem} onPress={handleLogout}>
              <View style={styles.menuItemIconDanger}>
                <Ionicons name="log-out-outline" size={20} color={COLORS.error} />
              </View>
              <Text style={styles.menuItemTextDanger}>Cerrar sesión</Text>
            </AnimatedPressable>
          </View>
        </Animated.View>

        <View style={styles.bottomSpacer} />
        </View>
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

  // Header row
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: COLORS.primary,
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.3,
  },

  // Hero
  profileHero: {
    backgroundColor: COLORS.primary,
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 28,
    paddingHorizontal: 24,
  },
  avatarRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.warningLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  avatarText: {
    color: COLORS.primaryDarker,
    fontSize: 28,
    fontWeight: "800",
  },
  profileName: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginBottom: 3,
    textAlign: "center",
  },
  profileEmail: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 13,
    marginBottom: 6,
  },
  profileBio: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 14,
  },
  publicProfileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 4,
  },
  publicProfileBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "600",
  },

  // Scroll
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  menuArea: {
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 8,
  },
  appearanceWrap: {
    padding: 14,
    gap: 12,
  },
  appearanceHint: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },

  // Groups
  groupLabel: {
    color: COLORS.primaryDark,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 8,
    marginLeft: 4,
    opacity: 0.6,
  },
  menuGroup: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    overflow: "hidden",
    marginBottom: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  menuDivider: {
    height: 1,
    backgroundColor: COLORS.gray[100],
    marginLeft: 62,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  menuItemIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center",
    justifyContent: "center",
  },
  menuItemIconDanger: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.errorLighter,
    alignItems: "center",
    justifyContent: "center",
  },
  menuItemText: {
    color: COLORS.gray[900],
    fontSize: 15,
    fontWeight: "500",
    flex: 1,
  },
  menuItemTextDanger: {
    color: COLORS.error,
    fontSize: 15,
    fontWeight: "500",
    flex: 1,
  },
  bottomSpacer: {
    height: 20,
  },
});

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

interface Notification {
  id: string;
  type: "order_status" | "low_stock" | "general";
  title: string;
  body: string;
  date: string;
  read: boolean;
  route?: string;
}

// TODO: reemplazar con datos de la API / push notifications
const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: "1",
    type: "order_status",
    title: "Orden enviada",
    body: "Tu orden #SAK-3251 fue enviada. Código: AR1234567",
    date: "Hace 2 horas",
    read: false,
    route: "/order-detail/1",
  },
  {
    id: "2",
    type: "order_status",
    title: "Orden confirmada",
    body: "Tu orden #HTQ-7216 fue confirmada por el vendedor",
    date: "Ayer",
    read: false,
    route: "/order-detail/2",
  },
  {
    id: "3",
    type: "low_stock",
    title: "Stock bajo",
    body: "Anteojos De Lectura B+d Smart tiene solo 3 unidades",
    date: "Ayer",
    read: true,
    route: "/listing-detail/2",
  },
  {
    id: "4",
    type: "order_status",
    title: "Nueva venta",
    body: "Recibiste una nueva orden #JOA-8219 por $59.847",
    date: "30/03/2026",
    read: true,
    route: "/sale-detail/3",
  },
  {
    id: "5",
    type: "general",
    title: "Bienvenido a Bazaar",
    body: "Tu cuenta fue creada exitosamente. ¡Empezá a explorar!",
    date: "29/03/2026",
    read: true,
  },
];

const NOTIFICATION_ICON: Record<
  Notification["type"],
  { name: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  order_status: { name: "bag-outline", color: "#c2410c", bg: "#fff7ed" },
  low_stock: { name: "warning-outline", color: "#d97706", bg: "#fef3c7" },
  general: { name: "information-circle-outline", color: "#2563eb", bg: "#dbeafe" },
};

export const NotificationsScreen = () => {
  const router = useRouter();

  const unreadCount = MOCK_NOTIFICATIONS.filter((n) => !n.read).length;

  const renderNotification = ({ item }: { item: Notification }) => {
    const iconConf = NOTIFICATION_ICON[item.type];
    return (
      <TouchableOpacity
        style={[styles.notifRow, !item.read && styles.notifRowUnread]}
        activeOpacity={0.7}
        onPress={() => {
          if (item.route) {
            router.push(item.route as never);
          }
        }}
      >
        <View style={[styles.notifIcon, { backgroundColor: iconConf.bg }]}>
          <Ionicons name={iconConf.name} size={20} color={iconConf.color} />
        </View>
        <View style={styles.notifContent}>
          <View style={styles.notifHeader}>
            <Text
              style={[
                styles.notifTitle,
                !item.read && styles.notifTitleUnread,
              ]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            {!item.read && <View style={styles.unreadDot} />}
          </View>
          <Text style={styles.notifBody} numberOfLines={2}>
            {item.body}
          </Text>
          <Text style={styles.notifDate}>{item.date}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerBack}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Notificaciones</Text>
          <View style={{ width: 22 }} />
        </View>
      </SafeAreaView>

      {/* Unread count */}
      {unreadCount > 0 && (
        <View style={styles.unreadBanner}>
          <Text style={styles.unreadBannerText}>
            {unreadCount} {unreadCount === 1 ? "nueva" : "nuevas"}
          </Text>
        </View>
      )}

      {/* List */}
      <FlatList
        data={MOCK_NOTIFICATIONS}
        renderItem={renderNotification}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons
              name="notifications-off-outline"
              size={48}
              color="#d6d3d1"
            />
            <Text style={styles.emptyText}>No tenés notificaciones</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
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
  unreadBanner: {
    backgroundColor: "#fff7ed",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#fed7aa",
  },
  unreadBannerText: {
    color: "#c2410c",
    fontSize: 13,
    fontWeight: "600",
  },
  listContent: {
    paddingBottom: 20,
  },
  separator: {
    height: 1,
    backgroundColor: "#f5f5f4",
    marginLeft: 66,
  },
  notifRow: {
    flexDirection: "row",
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  notifRowUnread: {
    backgroundColor: "#fffbeb",
  },
  notifIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  notifContent: {
    flex: 1,
    gap: 2,
  },
  notifHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  notifTitle: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "400",
    flex: 1,
  },
  notifTitleUnread: {
    fontWeight: "600",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#c2410c",
  },
  notifBody: {
    color: "#78716c",
    fontSize: 13,
    lineHeight: 18,
  },
  notifDate: {
    color: "#a8a29e",
    fontSize: 11,
    marginTop: 2,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    color: "#78716c",
    fontSize: 14,
  },
});

import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { useRouter, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

interface OrderProduct {
  name: string;
  price: number;
  quantity: number;
  image: string | null;
}

type TimelineStatus =
  | "pagada"
  | "confirmada"
  | "en_preparacion"
  | "enviada"
  | "entregada"
  | "pago_rechazado"
  | "cancelada"
  | "reembolso_en_proceso"
  | "reembolso_procesado";

interface TimelineEntry {
  status: TimelineStatus;
  label: string;
  date: string | null;
  trackingCode?: string;
}

const TIMELINE_CONFIG: Record<
  TimelineStatus,
  { icon: keyof typeof Ionicons.glyphMap; activeColor: string }
> = {
  pagada: { icon: "cash-outline", activeColor: "#2e7820" },
  confirmada: { icon: "checkmark-circle-outline", activeColor: "#2e7820" },
  en_preparacion: { icon: "sync-circle", activeColor: "#c2410c" },
  enviada: { icon: "airplane-outline", activeColor: "#c2410c" },
  entregada: { icon: "checkmark-done-circle-outline", activeColor: "#2e7820" },
  pago_rechazado: { icon: "close-circle-outline", activeColor: "#b91c1c" },
  cancelada: { icon: "ban-outline", activeColor: "#b91c1c" },
  reembolso_en_proceso: { icon: "time-outline", activeColor: "#9333ea" },
  reembolso_procesado: { icon: "checkmark-done-outline", activeColor: "#6b7280" },
};

// TODO: reemplazar con datos de la API
const MOCK_ORDER = {
  orderNumber: "SAK-3251",
  products: [
    { name: "AirPods Pro 3ra Gen", price: 260999, quantity: 1, image: null },
    {
      name: "Anteojos De Lectura B+d Smart...",
      price: 49900,
      quantity: 2,
      image: null,
    },
  ] as OrderProduct[],
  currentStatus: "enviada" as TimelineStatus,
  timeline: [
    { status: "pagada", label: "Pagada", date: "12/03 08:51" },
    { status: "confirmada", label: "Confirmada", date: "12/03 09:00" },
    { status: "en_preparacion", label: "En preparación", date: "12/03 14:30" },
    {
      status: "enviada",
      label: "Enviada",
      date: "13/03 10:00",
      trackingCode: "AR1234567",
    },
    { status: "entregada", label: "Entregada", date: null },
  ] as TimelineEntry[],
};

export const OrderDetailScreen = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [showReceivedModal, setShowReceivedModal] = useState(false);

  // TODO: fetch order by id from API
  const order = { ...MOCK_ORDER, id: id ?? "1" };

  const canConfirmDelivery = order.currentStatus === "enviada";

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
          <Text style={styles.headerTitle}>Detalle de orden</Text>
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
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Order number */}
        <View style={styles.card}>
          <Text style={styles.orderNumber}>
            Orden #{order.orderNumber}
          </Text>
        </View>

        {/* Products */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Productos</Text>
          {order.products.map((product, index) => (
            <View key={index}>
              <View style={styles.productRow}>
                <View style={styles.productImage}>
                  <Ionicons name="image-outline" size={28} color="#d6d3d1" />
                </View>
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={1}>
                    {product.name}
                  </Text>
                  <Text style={styles.productPrice}>
                    ${product.price.toLocaleString("es-AR")}
                  </Text>
                  <Text style={styles.productQty}>
                    {product.quantity}{" "}
                    {product.quantity === 1 ? "unidad" : "unidades"}
                  </Text>
                </View>
              </View>
              {index < order.products.length - 1 && (
                <View style={styles.productDivider} />
              )}
            </View>
          ))}
        </View>

        {/* Timeline */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Estado</Text>
          <View style={styles.timeline}>
            {order.timeline.map((entry, index) => {
              const config = TIMELINE_CONFIG[entry.status];
              const isReached = entry.date !== null;
              const isLast = index === order.timeline.length - 1;
              const isCurrent = entry.status === order.currentStatus;
              const isFinalConnector = index === order.timeline.length - 2;
              const lineColor = isReached
                ? isFinalConnector
                  ? "#c2410c"
                  : "#2e7820"
                : "#e7e5e4";
              const iconBackgroundColor = isReached
                ? entry.status === "enviada"
                  ? config.activeColor
                  : "#2e7820"
                : "#e7e5e4";

              return (
                <View key={entry.status} style={styles.timelineItem}>
                  {/* Vertical line */}
                  {!isLast && (
                    <View
                      style={[
                        styles.timelineLine,
                        {
                          backgroundColor: lineColor,
                        },
                      ]}
                    />
                  )}

                  {/* Icon */}
                  <View
                    style={[
                      styles.timelineIcon,
                      {
                        backgroundColor: iconBackgroundColor,
                      },
                    ]}
                  >
                    <Ionicons
                      name={config.icon}
                      size={16}
                      color={isReached ? "#ffffff" : "#a8a29e"}
                    />
                  </View>

                  {/* Content */}
                  <View style={styles.timelineContent}>
                    <Text
                      style={[
                        styles.timelineLabel,
                        isCurrent && styles.timelineLabelCurrent,
                        !isReached && styles.timelineLabelPending,
                      ]}
                    >
                      {entry.label}
                    </Text>
                    <Text style={styles.timelineDate}>
                      {entry.date ?? "—"}
                    </Text>

                    {/* Tracking code */}
                    {entry.trackingCode && (
                      <TouchableOpacity
                        style={styles.trackingBadge}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.trackingText}>
                          Código: {entry.trackingCode}
                        </Text>
                        <Ionicons
                          name="copy-outline"
                          size={13}
                          color="#c2410c"
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Confirm delivery button */}
      {canConfirmDelivery && (
        <SafeAreaView edges={["bottom"]} style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.confirmButton}
            activeOpacity={0.8}
            onPress={() => setShowReceivedModal(true)}
          >
            <Text style={styles.confirmButtonText}>Ya lo recibí</Text>
          </TouchableOpacity>
        </SafeAreaView>
      )}

      <Modal
        visible={showReceivedModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowReceivedModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>¿Recibiste tu pedido?</Text>
            <Text style={styles.modalSubtitle}>
              Confirmá el recibo sólo si tenés el producto en tus manos
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondaryButton}
                activeOpacity={0.8}
                onPress={() => setShowReceivedModal(false)}
              >
                <Text style={styles.modalSecondaryButtonText}>Todavía no</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryButton}
                activeOpacity={0.8}
                onPress={() => setShowReceivedModal(false)}
              >
                <Text style={styles.modalPrimaryButtonText}>Sí, lo recibí</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  card: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
  },
  orderNumber: {
    color: "#1c1917",
    fontSize: 15,
    fontWeight: "700",
  },
  sectionLabel: {
    color: "#78716c",
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 10,
  },
  productRow: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 8,
  },
  productImage: {
    width: 64,
    height: 64,
    backgroundColor: "#f5f5f4",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
  },
  productInfo: {
    flex: 1,
    gap: 2,
  },
  productName: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "400",
  },
  productPrice: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "700",
  },
  productQty: {
    color: "#78716c",
    fontSize: 12,
  },
  productDivider: {
    height: 1,
    backgroundColor: "#f5f5f4",
    marginVertical: 4,
  },
  timeline: {
    paddingLeft: 4,
    gap: 0,
  },
  timelineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: 56,
    position: "relative",
  },
  timelineLine: {
    position: "absolute",
    left: 14,
    top: 30,
    bottom: -2,
    width: 2,
  },
  timelineIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  timelineContent: {
    flex: 1,
    marginLeft: 12,
    paddingBottom: 16,
  },
  timelineLabel: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "500",
  },
  timelineLabelCurrent: {
    color: "#c2410c",
    fontWeight: "600",
  },
  timelineLabelPending: {
    color: "#a8a29e",
  },
  timelineDate: {
    color: "#78716c",
    fontSize: 12,
    marginTop: 2,
  },
  trackingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fff7ed",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: "flex-start",
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#fed7aa",
  },
  trackingText: {
    color: "#c2410c",
    fontSize: 12,
    fontWeight: "500",
  },
  bottomBar: {
    backgroundColor: "#fef3c7",
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#e7e5e4",
  },
  confirmButton: {
    backgroundColor: "#c2410c",
    borderRadius: 8,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  confirmButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  modalCard: {
    backgroundColor: "#f5ebc1",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e6d6a8",
    paddingHorizontal: 16,
    paddingVertical: 18,
  },
  modalTitle: {
    color: "#1c1917",
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 28,
  },
  modalSubtitle: {
    color: "#57534e",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  modalSecondaryButton: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#c2410c",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5ebc1",
  },
  modalSecondaryButtonText: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "500",
  },
  modalPrimaryButton: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    backgroundColor: "#c2410c",
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
});

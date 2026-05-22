import { useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Modal,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import { getVouchersBySeller, createVoucher, updateVoucher, deleteVoucher } from "@services/vouchers";
import { getErrorMessage } from "@utils/index";
import type { VoucherNormalized } from "@/types";

interface CreateVoucherForm {
  code: string;
  discountPercentage: string;
  expirationDate: string; // YYYY-MM-DD
}

type ModalState = "closed" | "create" | "edit" | "confirm_delete";

export const VouchersScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const [vouchers, setVouchers] = useState<VoucherNormalized[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [modalState, setModalState] = useState<ModalState>("closed");
  const [editingVoucher, setEditingVoucher] = useState<VoucherNormalized | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  // Form state
  const [form, setForm] = useState<CreateVoucherForm>({
    code: "",
    discountPercentage: "",
    expirationDate: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const sellerId = user ? Number(String(user.id).trim()) : null;

  const loadVouchers = useCallback(async () => {
    if (!sellerId) return;

    setIsLoading(true);
    setError(null);

    try {
      const data = await getVouchersBySeller(sellerId);
      setVouchers(data);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudieron cargar los cupones. Intentá de nuevo."));
    } finally {
      setIsLoading(false);
    }
  }, [sellerId]);

  useFocusEffect(
    useCallback(() => {
      loadVouchers();
    }, [loadVouchers])
  );

  const resetForm = () => {
    setForm({ code: "", discountPercentage: "", expirationDate: "" });
    setFormError(null);
    setEditingVoucher(null);
  };

  const formatExpirationDateInput = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, 8);
    const year = digits.slice(0, 4);
    const month = digits.slice(4, 6);
    const day = digits.slice(6, 8);

    if (digits.length <= 4) {
      return year;
    }

    if (digits.length <= 6) {
      return `${year}-${month}`;
    }

    return `${year}-${month}-${day}`;
  };

  const validateForm = () => {
    if (!form.code.trim()) {
      setFormError("El código del cupón es obligatorio");
      return false;
    }

    // CA 2: Validar código duplicado (solo en creación)
    if (!editingVoucher && vouchers.some(v => v.code === form.code.trim().toUpperCase())) {
      setFormError("Este código de cupón ya está en uso");
      return false;
    }

    if (!form.discountPercentage.trim()) {
      setFormError("El porcentaje de descuento es obligatorio");
      return false;
    }

    const discountNum = parseFloat(form.discountPercentage);
    if (isNaN(discountNum) || discountNum <= 0 || discountNum > 100) {
      setFormError("El descuento debe estar entre 1 y 100");
      return false;
    }

    if (!form.expirationDate.trim()) {
      setFormError("La fecha de expiración es obligatoria");
      return false;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.expirationDate)) {
      setFormError("La fecha debe tener formato YYYY-MM-DD");
      return false;
    }

    const expDate = new Date(form.expirationDate);
    if (expDate < new Date()) {
      setFormError("La fecha de expiración no puede ser en el pasado");
      return false;
    }

    return true;
  };

  const handleCreateVoucher = async () => {
    if (!validateForm() || !sellerId) return;

    setIsSubmitting(true);
    setFormError(null);

    try {
      const newVoucher = await createVoucher({
        code: form.code.trim().toUpperCase(),
        percentage: parseFloat(form.discountPercentage),
        dateExpired: form.expirationDate,
        sellerId,
      });

      setVouchers((prev) => [...prev, newVoucher]);
      setModalState("closed");
      resetForm();
    } catch (err) {
      // CA 2: Mejorar manejo de códigos duplicados
      if (err instanceof Error) {
        const message = err.message.toLowerCase();
        if (message.includes("duplicate") || message.includes("ya existe") || message.includes("ya está en uso")) {
          setFormError("Este código de cupón ya está en uso");
        } else {
          setFormError(getErrorMessage(err, "Error al crear el cupón. Intentá de nuevo."));
        }
      } else {
        setFormError("Error al crear el cupón. Intentá de nuevo.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateVoucher = async () => {
    if (!validateForm() || !editingVoucher || !sellerId) return;

    setIsSubmitting(true);
    setFormError(null);

    try {
      const updated = await updateVoucher(editingVoucher.id, {
        code: form.code.trim().toUpperCase(),
        percentage: parseFloat(form.discountPercentage),
        dateExpired: form.expirationDate,
      });

      setVouchers((prev) =>
        prev.map((v) => (v.id === editingVoucher.id ? updated : v))
      );
      setModalState("closed");
      resetForm();
    } catch (err) {
      if (err instanceof Error) {
        const message = err.message.toLowerCase();
        if (message.includes("duplicate") || message.includes("ya existe") || message.includes("ya está en uso")) {
          setFormError("Este código de cupón ya está en uso");
        } else {
          setFormError(getErrorMessage(err, "Error al actualizar el cupón. Intentá de nuevo."));
        }
      } else {
        setFormError("Error al actualizar el cupón. Intentá de nuevo.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteVoucher = async () => {
    if (!deleteTargetId) return;

    setIsSubmitting(true);

    try {
      await deleteVoucher(deleteTargetId);
      setVouchers((prev) => prev.filter((v) => v.id !== deleteTargetId));
      setModalState("closed");
      setDeleteTargetId(null);
    } catch (err) {
      setFormError(getErrorMessage(err, "Error al eliminar el cupón. Intentá de nuevo."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCreateModal = () => {
    resetForm();
    setModalState("create");
  };

  const openEditModal = (voucher: VoucherNormalized) => {
    setEditingVoucher(voucher);
    setForm({
      code: voucher.code,
      discountPercentage: String(voucher.discountPercentage),
      expirationDate: voucher.expirationDate.split("T")[0], // Extract date part
    });
    setFormError(null);
    setModalState("edit");
  };

  const openDeleteConfirm = (voucherId: number) => {
    setDeleteTargetId(voucherId);
    setModalState("confirm_delete");
  };

  // CA 3: Toggle activo/inactivo
  const handleToggleActive = async (voucher: VoucherNormalized) => {
    setIsSubmitting(true);

    try {
      const updated = await updateVoucher(voucher.id, {
        state: voucher.active ? "DISABLE" : "ENABLE",
      });

      setVouchers((prev) =>
        prev.map((v) => (v.id === voucher.id ? updated : v))
      );
    } catch (err) {
      console.error("Error toggling voucher state:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("es-AR");
  };

  const isExpired = (dateString: string) => {
    return new Date(dateString) < new Date();
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={20} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mis Cupones</Text>
          <TouchableOpacity style={styles.addButton} onPress={openCreateModal}>
            <Ionicons name="add" size={24} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#c2410c" />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color="#b91c1c" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={loadVouchers}
          >
            <Text style={styles.retryButtonText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : vouchers.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="ticket-outline" size={48} color="#c2410c" />
          <Text style={styles.emptyTitle}>Sin cupones todavía</Text>
          <Text style={styles.emptyText}>Crea tu primer cupón para atraer más clientes</Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={openCreateModal}
          >
            <Text style={styles.emptyButtonText}>Crear cupón</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {vouchers.map((voucher) => (
            <View
              key={voucher.id}
              style={[
                styles.voucherCard,
                isExpired(voucher.expirationDate) && styles.voucherCardExpired,
                !voucher.active && styles.voucherCardInactive,
              ]}
            >
              <View style={styles.voucherHeader}>
                <View style={styles.voucherInfo}>
                  <Text style={styles.voucherCode}>{voucher.code}</Text>
                  <View style={styles.voucherBadges}>
                    {!voucher.active && (
                      <View style={styles.inactiveBadge}>
                        <Text style={styles.inactiveBadgeText}>Inactivo</Text>
                      </View>
                    )}
                    {isExpired(voucher.expirationDate) && (
                      <View style={styles.expiredBadge}>
                        <Text style={styles.expiredBadgeText}>Expirado</Text>
                      </View>
                    )}
                  </View>
                </View>
                <View style={styles.voucherActions}>
                  <TouchableOpacity 
                    onPress={() => handleToggleActive(voucher)}
                    disabled={isSubmitting}
                  >
                    <Ionicons 
                      name={voucher.active ? "toggle" : "toggle-outline"} 
                      size={24} 
                      color={voucher.active ? "#2e7820" : "#78716c"} 
                    />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openEditModal(voucher)}>
                    <Ionicons name="pencil" size={20} color="#c2410c" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openDeleteConfirm(voucher.id)}>
                    <Ionicons name="trash" size={20} color="#b91c1c" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.voucherDetails}>
                <View style={styles.voucherDetailRow}>
                  <Text style={styles.voucherDetailLabel}>Descuento:</Text>
                  <Text style={styles.voucherDetailValue}>
                    {voucher.discountPercentage}%
                  </Text>
                </View>
                <View style={styles.voucherDetailRow}>
                  <Text style={styles.voucherDetailLabel}>Expira:</Text>
                  <Text style={styles.voucherDetailValue}>
                    {formatDate(voucher.expirationDate)}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Modals */}

      {/* Create/Edit Modal */}
      <Modal
        visible={modalState === "create" || modalState === "edit"}
        transparent
        animationType="slide"
      >
        <SafeAreaView style={styles.modalContainer} edges={["top", "bottom"]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setModalState("closed")}>
              <Text style={styles.modalCloseButton}>Cancelar</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {modalState === "create" ? "Nuevo cupón" : "Editar cupón"}
            </Text>
            <TouchableOpacity
              onPress={
                modalState === "create"
                  ? handleCreateVoucher
                  : handleUpdateVoucher
              }
              disabled={isSubmitting}
            >
              <Text
                style={[
                  styles.modalSaveButton,
                  isSubmitting && styles.modalSaveButtonDisabled,
                ]}
              >
                {isSubmitting ? "Guardando..." : "Guardar"}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.modalContent}
            contentContainerStyle={styles.modalScrollContent}
          >
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Código del cupón *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="ej. SAVE20"
                placeholderTextColor="#78716c"
                value={form.code}
                onChangeText={(text) =>
                  setForm({ ...form, code: text.toUpperCase() })
                }
                autoCapitalize="characters"
                editable={!isSubmitting}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Porcentaje de descuento (%) *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="ej. 20"
                placeholderTextColor="#78716c"
                value={form.discountPercentage}
                onChangeText={(text) =>
                  setForm({ ...form, discountPercentage: text })
                }
                keyboardType="decimal-pad"
                editable={!isSubmitting}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Fecha de expiración (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="2026-12-31"
                placeholderTextColor="#78716c"
                value={form.expirationDate}
                onChangeText={(text) =>
                  setForm({
                    ...form,
                    expirationDate: formatExpirationDateInput(text),
                  })
                }
                keyboardType="number-pad"
                maxLength={10}
                editable={!isSubmitting}
              />
            </View>

            {formError && <Text style={styles.formError}>{formError}</Text>}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={modalState === "confirm_delete"}
        transparent
        animationType="fade"
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalContent}>
            <Ionicons name="warning" size={48} color="#b91c1c" />
            <Text style={styles.confirmModalTitle}>Eliminar cupón</Text>
            <Text style={styles.confirmModalText}>
              ¿Estás seguro de que querés eliminar este cupón? No se puede deshacer.
            </Text>

            <View style={styles.confirmModalButtons}>
              <TouchableOpacity
                style={styles.confirmModalCancelButton}
                onPress={() => setModalState("closed")}
                disabled={isSubmitting}
              >
                <Text style={styles.confirmModalCancelButtonText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.confirmModalDeleteButton}
                onPress={handleDeleteVoucher}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.confirmModalDeleteButtonText}>
                    Eliminar
                  </Text>
                )}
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
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  backButton: {
    position: "absolute",
    left: 16,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  addButton: {
    position: "absolute",
    right: 16,
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 16,
  },
  errorText: {
    color: "#b91c1c",
    fontSize: 14,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#c2410c",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 6,
  },
  retryButtonText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    color: "#1c1917",
    fontSize: 18,
    fontWeight: "600",
  },
  emptyText: {
    color: "#78716c",
    fontSize: 14,
    textAlign: "center",
  },
  emptyButton: {
    backgroundColor: "#c2410c",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 6,
    marginTop: 16,
  },
  emptyButtonText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  voucherCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 10,
    padding: 16,
  },
  voucherCardExpired: {
    opacity: 0.6,
  },
  voucherCardInactive: {
    opacity: 0.5,
    backgroundColor: "#f5f5f5",
  },
  voucherHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  voucherInfo: {
    flex: 1,
    gap: 8,
  },
  voucherCode: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "700",
  },
  voucherBadges: {
    flexDirection: "row",
    gap: 6,
  },
  inactiveBadge: {
    backgroundColor: "#e5e7eb",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  inactiveBadgeText: {
    color: "#6b7280",
    fontSize: 10,
    fontWeight: "600",
  },
  expiredBadge: {
    backgroundColor: "#fee2e2",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  expiredBadgeText: {
    color: "#b91c1c",
    fontSize: 10,
    fontWeight: "600",
  },
  voucherActions: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  voucherDetails: {
    gap: 8,
  },
  voucherDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  voucherDetailLabel: {
    color: "#78716c",
    fontSize: 12,
  },
  voucherDetailValue: {
    color: "#1c1917",
    fontSize: 12,
    fontWeight: "600",
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: "#fef3c7",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
  },
  modalCloseButton: {
    color: "#c2410c",
    fontSize: 14,
    fontWeight: "600",
  },
  modalTitle: {
    color: "#1c1917",
    fontSize: 16,
    fontWeight: "700",
  },
  modalSaveButton: {
    color: "#c2410c",
    fontSize: 14,
    fontWeight: "600",
  },
  modalSaveButtonDisabled: {
    opacity: 0.5,
  },
  modalContent: {
    flex: 1,
  },
  modalScrollContent: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 20,
  },
  formGroup: {
    gap: 8,
  },
  formLabel: {
    color: "#1c1917",
    fontSize: 13,
    fontWeight: "600",
  },
  formInput: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: "#1c1917",
  },
  formError: {
    color: "#b91c1c",
    fontSize: 12,
    marginTop: 8,
  },
  // Confirm Modal
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(28, 25, 23, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  confirmModalContent: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: "center",
    gap: 16,
  },
  confirmModalTitle: {
    color: "#1c1917",
    fontSize: 18,
    fontWeight: "700",
  },
  confirmModalText: {
    color: "#78716c",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  confirmModalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
    width: "100%",
  },
  confirmModalCancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#c2410c",
    borderRadius: 6,
    paddingVertical: 12,
  },
  confirmModalCancelButtonText: {
    color: "#c2410c",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
  confirmModalDeleteButton: {
    flex: 1,
    backgroundColor: "#b91c1c",
    borderRadius: 6,
    paddingVertical: 12,
  },
  confirmModalDeleteButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
});

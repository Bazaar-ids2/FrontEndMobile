import { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "@context/AuthContext";
import { getCategories, createProduct } from "@services/products";
import type { CategoryApi } from "@/types";
import { useAppAlert } from "@context/AppAlertContext";
import { getErrorMessage } from "@utils/index";
import DraggableFlatList, { ShadowDecorator, RenderItemParams } from "react-native-draggable-flatlist";

const MAX_DESCRIPTION = 500;
const MAX_IMAGES = 6;

interface ImageItem {
  uri: string;
  name: string;
  type: string;
}

interface ListingForm {
  name: string;
  categoryId: string;
  price: string;
  stock: string;
  description: string;
  images: ImageItem[];
}

export const NewListingScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { showAlert } = useAppAlert();
  const [categories, setCategories] = useState<CategoryApi[]>([]);
  const [form, setForm] = useState<ListingForm>({
    name: "",
    categoryId: "",
    price: "",
    stock: "",
    description: "",
    images: [],
  });
  const [showCategories, setShowCategories] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const cats = await getCategories();
      setCategories(cats);
    } catch (err) {
      console.error("Error loading categories:", err);
    }
  };

  const getCategoryName = (categoryId: string) => {
    return categories.find((c) => String(c.id) === categoryId)?.title || "";
  };

  const updateField = (field: keyof ListingForm, value: string) => {
    setForm({ ...form, [field]: value });
  };

  const priceNum = parseFloat(form.price) || 0;
  const stockNum = parseInt(form.stock, 10) || 0;

  const errors = {
    name: submitted && form.name.trim().length === 0,
    category: submitted && form.categoryId.length === 0,
    price: submitted && priceNum <= 0,
    stock: submitted && (form.stock.trim().length === 0 || stockNum < 0),
    description: submitted && form.description.trim().length === 0,
    images: submitted && form.images.length === 0,
  };

  const isFormValid =
    form.name.trim().length > 0 &&
    form.categoryId.length > 0 &&
    priceNum > 0 &&
    form.stock.trim().length > 0 &&
    stockNum >= 0 &&
    form.description.trim().length > 0 &&
    form.images.length > 0;

  const handlePublish = async () => {
    setSubmitted(true);
    if (!isFormValid || !user) {
      showAlert({ type: "warning", title: "Campos incompletos", message: "Por favor completá todos los campos antes de publicar" });
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await createProduct({
        sellerId: parseInt(String(user.id), 10),
        title: form.name,
        description: form.description,
        price: parseFloat(form.price),
        stock: parseInt(form.stock, 10),
        categoryId: parseInt(form.categoryId, 10),
        pictures: form.images,
      });

      showAlert({ type: "success", title: "¡Publicación creada!", message: "Tu producto ya está visible para los compradores" });
      router.back();
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "";
      const isUploadSize = rawMsg.toLowerCase().includes("upload size") || rawMsg.toLowerCase().includes("payload too large");
      if (isUploadSize) {
        const friendlyMsg = "Las imágenes superan el tamaño máximo permitido. Intentá con fotos más livianas o menos imágenes.";
        setError(friendlyMsg);
        showAlert({ type: "error", title: "Imágenes muy pesadas", message: friendlyMsg });
      } else {
        const friendlyMsg = getErrorMessage(err, "Error al crear la publicación. Intentá de nuevo.");
        setError(friendlyMsg);
        showAlert({ type: "error", title: "Error al publicar", message: friendlyMsg });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddImage = async () => {
    if (form.images.length >= MAX_IMAGES) return;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      showAlert({ type: "warning", title: "Permisos requeridos", message: "Necesitamos acceso a la galería para subir fotos" });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      orderedSelection: true,
      selectionLimit: MAX_IMAGES - form.images.length,
      allowsEditing: false,
      quality: 0.5,
    });

    if (!result.canceled && result.assets.length > 0) {
      const remainingSlots = MAX_IMAGES - form.images.length;
      const selectedAssets = result.assets.slice(0, remainingSlots);
      const mappedImages = selectedAssets.map((asset, index) => ({
        uri: asset.uri,
        name: asset.fileName || `image-${form.images.length + index}.jpg`,
        type: asset.mimeType || "image/jpeg",
      }));

      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...mappedImages],
      }));

      if (result.assets.length > remainingSlots) {
        showAlert({ type: "info", title: "Límite alcanzado", message: `Solo podés subir hasta ${MAX_IMAGES} imágenes` });
      }
    }
  };

  const handleRemoveImage = useCallback((index: number) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  }, []);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="light" backgroundColor="#c2410c" />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            disabled={isLoading}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nueva publicación</Text>
          <TouchableOpacity
            style={[styles.publishChip, isLoading && styles.publishChipDisabled]}
            onPress={handlePublish}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.publishChipText}>Publicar</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isDragging}
      >
        {/* Fotos del producto */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Fotos del producto (Mantené presionado para ordenar)</Text>
          <View style={styles.imagesRowContainer}>
            <DraggableFlatList
              horizontal
              style={styles.draggableList}
              data={form.images}
              onDragBegin={() => setIsDragging(true)}
              onDragEnd={({ data }) => {
                setIsDragging(false);
                setForm((prev) => ({ ...prev, images: data }));
              }}
              onRelease={() => setIsDragging(false)}
              keyExtractor={(item, index) => item.uri + index}
              contentContainerStyle={styles.dragglistContent}
              showsHorizontalScrollIndicator={false}
              simultaneousHandlers={scrollRef}
              renderItem={({ item, drag, isActive, getIndex }: RenderItemParams<ImageItem>) => {
                const index = getIndex() ?? 0;
                return (
                  <ShadowDecorator>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onLongPress={drag}
                      delayLongPress={180}
                      disabled={isActive || isLoading}
                      style={[styles.imagePreview, isActive && styles.imagePreviewActive]}
                    >
                      <Image source={{ uri: item.uri }} style={styles.previewImage} resizeMode="cover" />
                      
                      <View style={styles.orderBadge}>
                        <Text style={styles.orderBadgeText}>{index + 1}</Text>
                      </View>

                      <TouchableOpacity
                        style={styles.removeImageButton}
                        onPress={() => handleRemoveImage(index)}
                        disabled={isLoading}
                      >
                        <Ionicons name="close-circle" size={20} color="#b91c1c" />
                      </TouchableOpacity>
                      
                      {index === 0 && (
                        <View style={styles.coverBadge}>
                          <Text style={styles.coverBadgeText}>Portada</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  </ShadowDecorator>
                );
              }}
              ListHeaderComponent={() =>
                form.images.length < MAX_IMAGES ? (
                  <TouchableOpacity
                    style={[styles.addImageBox, { marginRight: 12 }]}
                    onPress={handleAddImage}
                  >
                    <Ionicons name="images-outline" size={24} color="#000000" />
                    <Text style={styles.addImageText}>Agregar</Text>
                  </TouchableOpacity>
                ) : null
              }
              ListFooterComponent={() => <View style={{ width: 4 }} />}
            />
          </View>
          {errors.images && (
            <Text style={styles.helperError}>Agregá una imagen para continuar</Text>
          )}
        </View>

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Form fields */}
        <View style={styles.section}>
          <Text style={styles.fieldLabel}>Nombre del producto</Text>
          <View style={[styles.inputContainer, errors.name && styles.inputError]}>
            <TextInput
              style={styles.input}
              placeholder="Ej: Taza de porcelana"
              placeholderTextColor="#78716c"
              value={form.name}
              onChangeText={(t) => updateField("name", t)}
              editable={!isLoading}
            />
            {errors.name && (
              <Ionicons name="alert-circle" size={20} color="#c2410c" style={styles.inputIcon} />
            )}
          </View>

          <Text style={styles.fieldLabel}>Categoría</Text>
          <TouchableOpacity
            style={[styles.selectContainer, errors.category && styles.inputError]}
            onPress={() => setShowCategories(!showCategories)}
            disabled={isLoading}
          >
            <Text
              style={[
                styles.selectText,
                !form.categoryId && styles.selectPlaceholder,
              ]}
            >
              {form.categoryId ? getCategoryName(form.categoryId) : "Seleccioná una categoría"}
            </Text>
            <Ionicons
              name={showCategories ? "chevron-up" : "chevron-down"}
              size={14}
              color="#78716c"
            />
          </TouchableOpacity>
          {showCategories && (
            <View style={styles.dropdown}>
              <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={String(cat.id)}
                    style={[
                      styles.dropdownItem,
                      form.categoryId === String(cat.id) && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setForm({ ...form, categoryId: String(cat.id) });
                      setShowCategories(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        form.categoryId === String(cat.id) && styles.dropdownItemTextActive,
                      ]}
                    >
                      {cat.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Precio + Stock row */}
          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Precio ($)</Text>
              <View style={[styles.inputContainer, errors.price && styles.inputError]}>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  placeholderTextColor="#78716c"
                  value={form.price}
                  onChangeText={(t) => updateField("price", t.replace(/[^0-9.]/g, ""))}
                  keyboardType="decimal-pad"
                />
                {errors.price && (
                  <Ionicons name="alert-circle" size={20} color="#c2410c" style={styles.inputIcon} />
                )}
              </View>
            </View>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Stock</Text>
              <View style={[styles.inputContainer, errors.stock && styles.inputError]}>
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor="#78716c"
                  value={form.stock}
                  onChangeText={(t) => updateField("stock", t.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                />
                {errors.stock && (
                  <Ionicons name="alert-circle" size={20} color="#c2410c" style={styles.inputIcon} />
                )}
              </View>
            </View>
          </View>

          <Text style={styles.fieldLabel}>Descripción</Text>
          <View style={[styles.textAreaContainer, errors.description && styles.inputError]}>
            <TextInput
              style={styles.textArea}
              placeholder="Describí tu producto..."
              placeholderTextColor="#78716c"
              value={form.description}
              onChangeText={(t) =>
                updateField("description", t.slice(0, MAX_DESCRIPTION))
              }
              multiline
              textAlignVertical="top"
            />
            <View style={styles.textAreaFooter}>
              {errors.description && (
                <Ionicons name="alert-circle" size={20} color="#c2410c" />
              )}
              <Text style={styles.charCount}>
                {form.description.length} / {MAX_DESCRIPTION}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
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
  publishChip: {
    backgroundColor: "rgba(254, 243, 199, 0.31)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  publishChipDisabled: {
    opacity: 0.6,
  },
  publishChipText: {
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
  section: {
    backgroundColor: "#fef3c7",
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 10,
  },
  sectionLabel: {
    color: "#1c1917",
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 12,
  },
  imagesRowContainer: {
    height: 110,
  },
  draggableList: {
    height: 110,
  },
  dragglistContent: {
    gap: 12,
    paddingRight: 16,
  },
  addImageBox: {
    width: 110,
    height: 110,
    borderWidth: 1,
    borderColor: "#000000",
    borderStyle: "dashed",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "#fef3c7",
  },
  addImageText: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "600",
  },
  imagePreview: {
    width: 110,
    height: 110,
    borderRadius: 8,
    backgroundColor: "#f5f5f4",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  imagePreviewActive: {
    borderColor: "#c2410c",
    borderWidth: 2,
    shadowColor: "#c2410c",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 10,
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  removeImageButton: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 999,
  },
  orderBadge: {
    position: "absolute",
    top: 4,
    left: 4,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  orderBadgeText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  coverBadge: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#c2410c",
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    alignItems: "center",
    paddingVertical: 4,
  },
  coverBadgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "500",
  },
  helperError: {
    color: "#c2410c",
    fontSize: 11,
    marginTop: 8,
  },
  errorBanner: {
    backgroundColor: "#fee2e2",
    borderLeftWidth: 4,
    borderLeftColor: "#c2410c",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 4,
  },
  errorText: {
    color: "#991b1b",
    fontSize: 12,
    fontWeight: "500",
  },
  fieldLabel: {
    color: "#1c1917",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 18,
    marginBottom: 10,
  },
  inputContainer: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 6,
    height: 45,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  inputError: {
    borderColor: "#c2410c",
  },
  input: {
    flex: 1,
    fontSize: 11,
    color: "#1c1917",
    height: "100%",
  },
  inputIcon: {
    marginLeft: 8,
  },
  selectContainer: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 6,
    height: 45,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectText: {
    fontSize: 11,
    color: "#1c1917",
  },
  selectPlaceholder: {
    color: "#78716c",
  },
  dropdown: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 6,
    marginTop: 4,
    overflow: "hidden",
  },
  dropdownScroll: {
    maxHeight: 180,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  dropdownItemActive: {
    backgroundColor: "#fef3c7",
  },
  dropdownItemText: {
    fontSize: 14,
    color: "#1c1917",
  },
  dropdownItemTextActive: {
    color: "#c2410c",
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfField: {
    flex: 1,
  },
  textAreaContainer: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 6,
    minHeight: 140,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  textArea: {
    flex: 1,
    fontSize: 11,
    color: "#1c1917",
    minHeight: 100,
  },
  textAreaFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 6,
  },
  charCount: {
    color: "#78716c",
    fontSize: 11,
  },
});

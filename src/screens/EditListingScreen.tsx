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
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { getCategories, getProductById, updateProduct, addProductImage, deleteProductImage } from "@services/products";
import type { CategoryApi, ProductUpdateDTO } from "@/types";
import { useAppAlert } from "@context/AppAlertContext";
import { getErrorMessage } from "@utils/index";
import Animated, { FadeInUp } from "react-native-reanimated";
import { BORDER_RADIUS, SHADOWS, AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { FadeInImage } from "@components/index";
import { SPACING } from "@constants/spacing";
import { ScreenLoader } from "@components/ScreenLoader";
import { ProductDetailItem } from "@/types";

const MAX_DESCRIPTION = 500;
const MAX_IMAGES = 6;

interface ImageItem {
  uri: string;
  name?: string;
  type?: string;
  isExisting?: boolean;
}

interface ListingForm {
  name: string;
  categoryId: string;
  price: string;
  description: string;
  images: ImageItem[];
}

export const EditListingScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { showAlert } = useAppAlert();

  const [categories, setCategories] = useState<CategoryApi[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  const [form, setForm] = useState<ListingForm>({
    name: "",
    categoryId: "",
    price: "",
    description: "",
    images: [],
  });
  const [showCategories, setShowCategories] = useState(false);

  const [productData, setProductData] = useState<ProductDetailItem | null>(null);

  const loadData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const [cats, product] = await Promise.all([getCategories(), getProductById(id)]);
      setCategories(cats);
      setProductData(product);
      
      const foundCategory = cats.find((c) => c.title === product.category);
      
      setForm({
        name: product.name,
        categoryId: foundCategory ? String(foundCategory.id) : "",
        price: String(product.price),
        description: product.description,
        images: product.images.map((uri) => ({ uri, isExisting: true })),
      });
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo cargar la información. Intentá de nuevo."));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => { loadData(); }, [loadData]);

  const getCategoryName = (categoryId: string) =>
    categories.find((c) => String(c.id) === categoryId)?.title || "Seleccioná una categoría";

  const updateField = (field: keyof ListingForm, value: string) =>
    setForm({ ...form, [field]: value });

  const priceNum = parseFloat(form.price) || 0;

  const isFormValid =
    form.name.trim().length > 0 &&
    form.categoryId.length > 0 &&
    priceNum > 0 &&
    form.description.trim().length > 0 &&
    form.images.length > 0;

  const handleSave = async () => {
    if (!isFormValid || !id || !productData) {
      showAlert({ type: "warning", title: "Campos incompletos", message: "Por favor completá todos los campos antes de guardar" });
      return;
    }
    setIsSaving(true);
    try {
      // Extract filenames from URIs (assuming they are URLs or local paths)
      const pictures = form.images.map(img => {
        const lastPart = img.uri.split("/").pop() || "";
        // If it's an existing image (URL), it might be encoded. 
        // We decode it to get the raw filename the backend expects.
        const filename = decodeURIComponent(lastPart);
        console.log('[EditListing] Parsing URI:', { uri: img.uri, extracted: filename });
        return filename;
      });

      console.log('[EditListing] Final pictures array:', pictures);

      await updateProduct(id, {
        title: form.name,
        description: form.description,
        price: priceNum,
        stock: productData.stock, // Use original stock
        categoryId: parseInt(form.categoryId, 10),
        sellerId: productData.sellerId,
        state: productData.rawState as ProductUpdateDTO['state'], // Keep the same state as requested
        pictures: pictures,
      });
      showAlert({ type: "success", title: "Cambios guardados", message: "La publicación se actualizó correctamente" });
      router.back();
    } catch (err) {
      showAlert({ type: "error", title: "Error al guardar", message: getErrorMessage(err, "No se pudieron guardar los cambios. Intentá de nuevo.") });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddImage = async () => {
    if (form.images.length >= MAX_IMAGES || !id) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      showAlert({ type: "warning", title: "Permisos requeridos", message: "Necesitamos acceso a la galería" });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.5,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const imageName = asset.fileName || `image-${Date.now()}.jpg`;
      console.log('[EditListing] Prepared image for upload:', { name: imageName, uri: asset.uri });
      
      setIsSaving(true);
      try {
        await addProductImage(id, {
          uri: asset.uri,
          name: imageName,
          type: asset.mimeType || "image/jpeg",
        });
        await loadData();
      } catch {
        showAlert({ type: "error", title: "Error", message: "No se pudo subir la imagen" });
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleRemoveImage = async (index: number) => {
    const img = form.images[index];
    if (form.images.length <= 1) {
      showAlert({ type: "info", title: "Imagen requerida", message: "La publicación debe tener al menos una imagen" });
      return;
    }
    if (img.isExisting && id) {
      const filename = img.uri.split("/").pop();
      if (!filename) return;
      setIsSaving(true);
      try {
        await deleteProductImage(filename);
        setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
      } catch {
        showAlert({ type: "error", title: "Error", message: "No se pudo eliminar la imagen" });
      } finally {
        setIsSaving(false);
      }
    } else {
      setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
    }
  };

  // ── Loading state ──────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.primaryContainer }}>
        <StatusBar style="light" backgroundColor={COLORS.primary} />
        <ScreenLoader
          title="Cargando publicación..."
          subtitle="Obteniendo información del producto"
          icon="create-outline"
        />
      </View>
    );
  }

  // ── Error state ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <View style={styles.feedbackContainer}>
        <StatusBar style="light" backgroundColor={COLORS.primary} />
        <View style={styles.errorIconWrap}>
          <Ionicons name="alert-circle-outline" size={36} color={COLORS.primary} />
        </View>
        <Text style={styles.feedbackTitle}>No pudimos cargar</Text>
        <Text style={styles.feedbackSubtitle}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
          <Text style={styles.retryBtnText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.navBtn} onPress={() => router.back()} disabled={isSaving}>
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Editar publicación</Text>
            <Text style={styles.headerSubtitle}>Actualizá los datos de tu producto</Text>
          </View>
          <TouchableOpacity
            style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="checkmark" size={16} color={COLORS.white} />
                <Text style={styles.saveBtnText}>Guardar</Text>
              </>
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
      >
        {/* ── Fotos ── */}
        <Animated.View entering={FadeInUp.delay(50).duration(400)} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderIcon}>
              <Ionicons name="images" size={18} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Fotos del producto</Text>
              <Text style={styles.cardSubtitle}>Tocá el {"\"+\""} para agregar más</Text>
            </View>
            <View style={styles.imageCounter}>
              <Text style={styles.imageCounterText}>{form.images.length}/{MAX_IMAGES}</Text>
            </View>
          </View>

          <View style={styles.imagesRowContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.imagesRow}>
              {form.images.length < MAX_IMAGES && (
                <TouchableOpacity style={styles.addImageBox} onPress={handleAddImage} disabled={isSaving}>
                  {isSaving ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <>
                      <Ionicons name="camera-outline" size={28} color={COLORS.primary} />
                      <Text style={styles.addImageText}>Agregar</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
              {form.images.map((img, index) => (
                <View key={img.uri + index} style={styles.imagePreview}>
                  <FadeInImage source={{ uri: img.uri }} style={styles.previewImage} resizeMode="cover" />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => handleRemoveImage(index)}
                    disabled={isSaving}
                  >
                    <Ionicons name="close-circle" size={22} color={COLORS.error} />
                  </TouchableOpacity>
                  {index === 0 && (
                    <View style={styles.coverBadge}>
                      <Text style={styles.coverBadgeText}>Portada</Text>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>
        </Animated.View>

        {/* ── Información ── */}
        <Animated.View entering={FadeInUp.delay(120).duration(400)} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderIcon}>
              <Ionicons name="create" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.cardTitle}>Información del producto</Text>
          </View>

          {/* Nombre */}
          <Text style={styles.fieldLabel}>Nombre del producto</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="pricetag-outline" size={18} color={COLORS.gray[400]} style={styles.inputLeadIcon} />
            <TextInput
              style={styles.input}
              value={form.name}
              onChangeText={(t) => updateField("name", t)}
              editable={!isSaving}
              placeholder="Nombre del producto"
              placeholderTextColor={COLORS.gray[400]}
            />
          </View>

          {/* Categoría */}
          <Text style={styles.fieldLabel}>Categoría</Text>
          <TouchableOpacity
            style={styles.selectWrapper}
            onPress={() => setShowCategories(!showCategories)}
            disabled={isSaving}
          >
            <Ionicons name="grid-outline" size={18} color={COLORS.gray[400]} style={styles.inputLeadIcon} />
            <Text style={[styles.selectText, !form.categoryId && styles.selectPlaceholder]}>
              {getCategoryName(form.categoryId)}
            </Text>
            <Ionicons name={showCategories ? "chevron-up" : "chevron-down"} size={16} color={COLORS.gray[400]} />
          </TouchableOpacity>
          {showCategories && (
            <View style={styles.dropdown}>
              <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={String(cat.id)}
                    style={[styles.dropdownItem, form.categoryId === String(cat.id) && styles.dropdownItemActive]}
                    onPress={() => { updateField("categoryId", String(cat.id)); setShowCategories(false); }}
                  >
                    {form.categoryId === String(cat.id) && (
                      <Ionicons name="checkmark" size={16} color={COLORS.primary} style={{ marginRight: 8 }} />
                    )}
                    <Text style={[styles.dropdownItemText, form.categoryId === String(cat.id) && styles.dropdownItemTextActive]}>
                      {cat.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Precio */}
          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Precio ($)</Text>
              <View style={styles.inputWrapper}>
                <Text style={[styles.currencyPrefix, { color: COLORS.gray[500] }]}>$</Text>
                <TextInput
                  style={styles.input}
                  value={form.price}
                  onChangeText={(t) => updateField("price", t.replace(/[^0-9.]/g, ""))}
                  keyboardType="decimal-pad"
                  editable={!isSaving}
                  placeholder="0.00"
                  placeholderTextColor={COLORS.gray[400]}
                />
              </View>
            </View>
          </View>

          {/* Descripción */}
          <Text style={styles.fieldLabel}>Descripción</Text>
          <View style={styles.textAreaWrapper}>
            <TextInput
              style={styles.textArea}
              value={form.description}
              onChangeText={(t) => updateField("description", t.slice(0, MAX_DESCRIPTION))}
              multiline
              textAlignVertical="top"
              editable={!isSaving}
              placeholder="Describí tu producto..."
              placeholderTextColor={COLORS.gray[400]}
            />
            <Text style={[styles.charCount, form.description.length > MAX_DESCRIPTION * 0.9 && styles.charCountWarn]}>
              {form.description.length} / {MAX_DESCRIPTION}
            </Text>
          </View>
        </Animated.View>

        {/* Save button */}
        <Animated.View entering={FadeInUp.delay(200).duration(400)} style={[styles.saveFooter, { paddingBottom: insets.bottom }]}>
          <TouchableOpacity
            style={[styles.saveFooterBtn, isSaving && styles.saveBtnDisabled]}
            onPress={handleSave}
            activeOpacity={0.85}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="save-outline" size={20} color={COLORS.white} />
                <Text style={styles.saveFooterText}>Guardar cambios</Text>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.primaryContainer },
  topSafeArea: { backgroundColor: COLORS.primary },

  // Feedback states
  feedbackContainer: {
    flex: 1, alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.primaryContainer, padding: SPACING[8], gap: SPACING[3],
  },
  errorIconWrap: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: COLORS.primaryContainer,
    borderWidth: 1, borderColor: "rgba(194,65,12,0.15)",
    alignItems: "center", justifyContent: "center", marginBottom: SPACING[2],
  },
  feedbackTitle: { fontSize: 17, fontWeight: "800", color: COLORS.gray[900], letterSpacing: -0.3 },
  feedbackSubtitle: { fontSize: 14, color: COLORS.gray[500], textAlign: "center", lineHeight: 20 },
  retryBtn: {
    marginTop: SPACING[2], backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING[6], paddingVertical: SPACING[3],
    ...SHADOWS.md, shadowColor: COLORS.primary,
  },
  retryBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },

  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING[4],
    paddingTop: SPACING[3],
    paddingBottom: SPACING[4],
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING[3],
  },
  navBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  headerCenter: { flex: 1 },
  headerTitle: { color: COLORS.white, fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  headerSubtitle: { color: "rgba(255,255,255,0.65)", fontSize: 11, fontWeight: "500", marginTop: 1 },
  saveBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
  },
  saveBtnDisabled: { opacity: 0.55 },
  saveBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },

  scroll: { flex: 1 },
  scrollContent: { padding: SPACING[4], paddingBottom: SPACING[10], gap: SPACING[4] },

  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING[5],
    ...SHADOWS.md,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: SPACING[3], marginBottom: SPACING[4] },
  cardHeaderIcon: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: COLORS.primaryContainer,
    alignItems: "center", justifyContent: "center",
  },
  cardTitle: { fontSize: 15, fontWeight: "800", color: COLORS.gray[900], letterSpacing: -0.3 },
  cardSubtitle: { fontSize: 11, color: COLORS.gray[500], marginTop: 1 },
  imageCounter: {
    backgroundColor: COLORS.primaryContainer,
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING[3], paddingVertical: 3,
  },
  imageCounterText: { fontSize: 12, fontWeight: "700", color: COLORS.primary },

  imagesRowContainer: { height: 120 },
  imagesRow: { gap: 10, paddingRight: SPACING[2] },
  addImageBox: {
    width: 120, height: 120,
    borderWidth: 2, borderColor: COLORS.primary, borderStyle: "dashed",
    borderRadius: BORDER_RADIUS.lg,
    alignItems: "center", justifyContent: "center", gap: 4,
    backgroundColor: COLORS.primaryContainer, marginRight: 10,
  },
  addImageText: { color: COLORS.primary, fontSize: 12, fontWeight: "700" },
  imagePreview: {
    width: 120, height: 120,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[100],
    borderWidth: 1, borderColor: COLORS.gray[200],
    overflow: "hidden", position: "relative", marginRight: 10,
  },
  previewImage: { width: "100%", height: "100%" },
  removeImageButton: {
    position: "absolute", top: 4, right: 4,
    backgroundColor: "rgba(255,255,255,0.92)", borderRadius: 999,
  },
  coverBadge: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.primary,
    alignItems: "center", paddingVertical: 4,
  },
  coverBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: "600" },

  fieldLabel: {
    fontSize: 13, fontWeight: "700", color: COLORS.gray[700],
    marginBottom: SPACING[2], marginTop: SPACING[4],
  },
  inputWrapper: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: COLORS.gray[50],
    borderWidth: 1.5, borderColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.lg, height: 50,
    paddingHorizontal: SPACING[3],
  },
  inputLeadIcon: { marginRight: SPACING[2] },
  currencyPrefix: { fontSize: 16, fontWeight: "700", marginRight: SPACING[2] },
  input: { flex: 1, fontSize: 15, color: COLORS.gray[900], height: "100%" },
  selectWrapper: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: COLORS.gray[50],
    borderWidth: 1.5, borderColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.lg, height: 50,
    paddingHorizontal: SPACING[3],
  },
  selectText: { flex: 1, fontSize: 15, color: COLORS.gray[900] },
  selectPlaceholder: { color: COLORS.gray[400] },
  dropdown: {
    backgroundColor: COLORS.surface,
    borderWidth: 1.5, borderColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.lg, marginTop: SPACING[1],
    overflow: "hidden", ...SHADOWS.sm,
  },
  dropdownScroll: { maxHeight: 200 },
  dropdownItem: {
    paddingHorizontal: SPACING[4], paddingVertical: SPACING[3],
    borderBottomWidth: 1, borderBottomColor: COLORS.gray[100],
    flexDirection: "row", alignItems: "center",
  },
  dropdownItemActive: { backgroundColor: COLORS.primaryContainer },
  dropdownItemText: { fontSize: 14, color: COLORS.gray[800] },
  dropdownItemTextActive: { color: COLORS.primary, fontWeight: "700" },
  row: { flexDirection: "row", gap: SPACING[3] },
  halfField: { flex: 1 },
  textAreaWrapper: {
    backgroundColor: COLORS.gray[50],
    borderWidth: 1.5, borderColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.lg,
    minHeight: 140,
    paddingHorizontal: SPACING[4],
    paddingTop: SPACING[3], paddingBottom: SPACING[2],
  },
  textArea: { flex: 1, fontSize: 15, color: COLORS.gray[900], minHeight: 100 },
  charCount: { fontSize: 11, color: COLORS.gray[400], textAlign: "right", marginTop: SPACING[1] },
  charCountWarn: { color: COLORS.warning },

  saveFooter: { marginTop: SPACING[2] },
  saveFooterBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING[2],
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xl, height: 56,
    ...SHADOWS.lg, shadowColor: COLORS.primary,
  },
  saveFooterText: { color: COLORS.white, fontSize: 16, fontWeight: "800" },
});

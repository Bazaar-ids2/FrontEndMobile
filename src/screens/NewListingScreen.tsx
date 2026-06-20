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
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "@context/AuthContext";
import { getCategories, createProduct } from "@services/products";
import type { CategoryApi } from "@/types";
import { useAppAlert } from "@context/AppAlertContext";
import { getErrorMessage } from "@utils/index";
import DraggableFlatList, { ShadowDecorator, RenderItemParams } from "react-native-draggable-flatlist";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { BORDER_RADIUS, SHADOWS, AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { FadeInImage } from "@components/index";
import { SPACING } from "@constants/spacing";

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
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const insets = useSafeAreaInsets();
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

  const getCategoryName = (categoryId: string) =>
    categories.find((c) => String(c.id) === categoryId)?.title || "";

  const updateField = (field: keyof ListingForm, value: string) =>
    setForm({ ...form, [field]: value });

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
        const msg = "Las imágenes superan el tamaño máximo permitido. Intentá con fotos más livianas o menos imágenes.";
        setError(msg);
        showAlert({ type: "error", title: "Imágenes muy pesadas", message: msg });
      } else {
        const msg = getErrorMessage(err, "Error al crear la publicación. Intentá de nuevo.");
        setError(msg);
        showAlert({ type: "error", title: "Error al publicar", message: msg });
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
      const remaining = MAX_IMAGES - form.images.length;
      const mapped = result.assets.slice(0, remaining).map((asset, i) => ({
        uri: asset.uri,
        name: asset.fileName || `image-${form.images.length + i}.jpg`,
        type: asset.mimeType || "image/jpeg",
      }));
      setForm((prev) => ({ ...prev, images: [...prev.images, ...mapped] }));
      if (result.assets.length > remaining) {
        showAlert({ type: "info", title: "Límite alcanzado", message: `Solo podés subir hasta ${MAX_IMAGES} imágenes` });
      }
    }
  };

  const handleRemoveImage = useCallback((index: number) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  }, []);

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.navBtn} onPress={() => router.back()} disabled={isLoading}>
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Nueva publicación</Text>
            <Text style={styles.headerSubtitle}>Completá todos los campos</Text>
          </View>
          <TouchableOpacity
            style={[styles.publishBtn, isLoading && styles.publishBtnDisabled]}
            onPress={handlePublish}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="checkmark" size={16} color={COLORS.white} />
                <Text style={styles.publishBtnText}>Publicar</Text>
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
        scrollEnabled={!isDragging}
      >
        {/* Error banner */}
        {error && (
          <Animated.View entering={FadeInDown.duration(300)} style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={COLORS.errorDark} />
            <Text style={styles.errorBannerText}>{error}</Text>
          </Animated.View>
        )}

        {/* ── Fotos ── */}
        <Animated.View entering={FadeInUp.delay(50).duration(400)} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderIcon}>
              <Ionicons name="images" size={18} color={COLORS.primary} />
            </View>
            <View>
              <Text style={styles.cardTitle}>Fotos del producto</Text>
              <Text style={styles.cardSubtitle}>Mantené presionado para reordenar</Text>
            </View>
            <View style={styles.imageCounter}>
              <Text style={styles.imageCounterText}>{form.images.length}/{MAX_IMAGES}</Text>
            </View>
          </View>

          <View style={styles.imagesRowContainer}>
            <DraggableFlatList
              horizontal
              style={styles.draggableList}
              data={form.images}
              onDragBegin={() => setIsDragging(true)}
              onDragEnd={({ data }) => { setIsDragging(false); setForm((prev) => ({ ...prev, images: data })); }}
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
                      <FadeInImage source={{ uri: item.uri }} style={styles.previewImage} resizeMode="cover" />
                      <View style={styles.orderBadge}>
                        <Text style={styles.orderBadgeText}>{index + 1}</Text>
                      </View>
                      <TouchableOpacity style={styles.removeImageButton} onPress={() => handleRemoveImage(index)} disabled={isLoading}>
                        <Ionicons name="close-circle" size={22} color={COLORS.error} />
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
                  <TouchableOpacity style={[styles.addImageBox, { marginRight: 12 }]} onPress={handleAddImage}>
                    <Ionicons name="camera-outline" size={28} color={COLORS.primary} />
                    <Text style={styles.addImageText}>Agregar</Text>
                    <Text style={styles.addImageHint}>foto</Text>
                  </TouchableOpacity>
                ) : null
              }
              ListFooterComponent={() => <View style={{ width: 4 }} />}
            />
          </View>
          {errors.images && (
            <View style={styles.fieldError}>
              <Ionicons name="alert-circle-outline" size={14} color={COLORS.error} />
              <Text style={styles.fieldErrorText}>Agregá al menos una imagen</Text>
            </View>
          )}
        </Animated.View>

        {/* ── Información básica ── */}
        <Animated.View entering={FadeInUp.delay(120).duration(400)} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderIcon}>
              <Ionicons name="create" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.cardTitle}>Información del producto</Text>
          </View>

          {/* Nombre */}
          <Text style={styles.fieldLabel}>Nombre del producto *</Text>
          <View style={[styles.inputWrapper, errors.name && styles.inputWrapperError]}>
            <Ionicons name="pricetag-outline" size={18} color={errors.name ? COLORS.error : COLORS.gray[400]} style={styles.inputLeadIcon} />
            <TextInput
              style={styles.input}
              placeholder="Ej: Taza de porcelana artesanal"
              placeholderTextColor={COLORS.gray[400]}
              value={form.name}
              onChangeText={(t) => updateField("name", t)}
              editable={!isLoading}
            />
          </View>
          {errors.name && <FieldError msg="Ingresá el nombre del producto" styles={styles} COLORS={COLORS} />}

          {/* Categoría */}
          <Text style={styles.fieldLabel}>Categoría *</Text>
          <TouchableOpacity
            style={[styles.selectWrapper, errors.category && styles.inputWrapperError]}
            onPress={() => setShowCategories(!showCategories)}
            disabled={isLoading}
          >
            <Ionicons name="grid-outline" size={18} color={errors.category ? COLORS.error : COLORS.gray[400]} style={styles.inputLeadIcon} />
            <Text style={[styles.selectText, !form.categoryId && styles.selectPlaceholder]}>
              {form.categoryId ? getCategoryName(form.categoryId) : "Seleccioná una categoría"}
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
                    onPress={() => { setForm({ ...form, categoryId: String(cat.id) }); setShowCategories(false); }}
                  >
                    {form.categoryId === String(cat.id) && <Ionicons name="checkmark" size={16} color={COLORS.primary} style={{ marginRight: 8 }} />}
                    <Text style={[styles.dropdownItemText, form.categoryId === String(cat.id) && styles.dropdownItemTextActive]}>
                      {cat.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
          {errors.category && <FieldError msg="Seleccioná una categoría" styles={styles} COLORS={COLORS} />}

          {/* Precio + Stock */}
          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Precio ($) *</Text>
              <View style={[styles.inputWrapper, errors.price && styles.inputWrapperError]}>
                <Text style={[styles.currencyPrefix, { color: errors.price ? COLORS.error : COLORS.gray[500] }]}>$</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  placeholderTextColor={COLORS.gray[400]}
                  value={form.price}
                  onChangeText={(t) => updateField("price", t.replace(/[^0-9.]/g, ""))}
                  keyboardType="decimal-pad"
                  editable={!isLoading}
                />
              </View>
              {errors.price && <FieldError msg="Ingresá un precio" styles={styles} COLORS={COLORS} />}
            </View>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Stock *</Text>
              <View style={[styles.inputWrapper, errors.stock && styles.inputWrapperError]}>
                <Ionicons name="layers-outline" size={18} color={errors.stock ? COLORS.error : COLORS.gray[400]} style={styles.inputLeadIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="0"
                  placeholderTextColor={COLORS.gray[400]}
                  value={form.stock}
                  onChangeText={(t) => updateField("stock", t.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                  editable={!isLoading}
                />
              </View>
              {errors.stock && <FieldError msg="Ingresá el stock" styles={styles} COLORS={COLORS} />}
            </View>
          </View>

          {/* Descripción */}
          <Text style={styles.fieldLabel}>Descripción *</Text>
          <View style={[styles.textAreaWrapper, errors.description && styles.inputWrapperError]}>
            <TextInput
              style={styles.textArea}
              placeholder="Describí tu producto en detalle: materiales, dimensiones, estado, etc."
              placeholderTextColor={COLORS.gray[400]}
              value={form.description}
              onChangeText={(t) => updateField("description", t.slice(0, MAX_DESCRIPTION))}
              multiline
              textAlignVertical="top"
              editable={!isLoading}
            />
            <View style={styles.textAreaFooter}>
              {errors.description && <Ionicons name="alert-circle" size={14} color={COLORS.error} />}
              <Text style={[styles.charCount, form.description.length > MAX_DESCRIPTION * 0.9 && styles.charCountWarn]}>
                {form.description.length} / {MAX_DESCRIPTION}
              </Text>
            </View>
          </View>
          {errors.description && <FieldError msg="Escribí una descripción" styles={styles} COLORS={COLORS} />}
        </Animated.View>

        {/* Publish button at bottom */}
        <Animated.View entering={FadeInUp.delay(200).duration(400)} style={[styles.publishFooter, { paddingBottom: insets.bottom }]}>
          <TouchableOpacity
            style={[styles.publishFooterBtn, isLoading && styles.publishBtnDisabled]}
            onPress={handlePublish}
            activeOpacity={0.85}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="rocket-outline" size={20} color={COLORS.white} />
                <Text style={styles.publishFooterText}>Publicar producto</Text>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const FieldError = ({ msg, styles, COLORS }: { msg: string; styles: any; COLORS: any }) => (
  <View style={styles.fieldError}>
    <Ionicons name="alert-circle-outline" size={13} color={COLORS.error} />
    <Text style={styles.fieldErrorText}>{msg}</Text>
  </View>
);

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.primaryContainer },
  topSafeArea: { backgroundColor: COLORS.primary },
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
  publishBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
  },
  publishBtnDisabled: { opacity: 0.55 },
  publishBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "700" },

  scroll: { flex: 1 },
  scrollContent: { padding: SPACING[4], paddingBottom: SPACING[10], gap: SPACING[4] },

  errorBanner: {
    flexDirection: "row", alignItems: "center", gap: SPACING[2],
    backgroundColor: COLORS.errorLighter,
    borderLeftWidth: 3, borderLeftColor: COLORS.error,
    borderRadius: BORDER_RADIUS.md, padding: SPACING[3],
  },
  errorBannerText: { color: COLORS.errorDark, fontSize: 13, fontWeight: "500", flex: 1 },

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
    marginLeft: "auto",
    backgroundColor: COLORS.primaryContainer,
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING[3], paddingVertical: 3,
  },
  imageCounterText: { fontSize: 12, fontWeight: "700", color: COLORS.primary },

  imagesRowContainer: { height: 120 },
  draggableList: { height: 120 },
  dragglistContent: { gap: 10, paddingRight: SPACING[2] },
  addImageBox: {
    width: 120, height: 120,
    borderWidth: 2, borderColor: COLORS.primary, borderStyle: "dashed",
    borderRadius: BORDER_RADIUS.lg,
    alignItems: "center", justifyContent: "center", gap: 2,
    backgroundColor: COLORS.primaryContainer,
  },
  addImageText: { color: COLORS.primary, fontSize: 12, fontWeight: "700" },
  addImageHint: { color: COLORS.primary, fontSize: 10, fontWeight: "500", opacity: 0.7 },
  imagePreview: {
    width: 120, height: 120,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.gray[100],
    borderWidth: 1, borderColor: COLORS.gray[200],
    overflow: "hidden", position: "relative",
  },
  imagePreviewActive: {
    borderColor: COLORS.primary, borderWidth: 2,
    ...SHADOWS.lg,
  },
  previewImage: { width: "100%", height: "100%" },
  removeImageButton: {
    position: "absolute", top: 4, right: 4,
    backgroundColor: "rgba(255,255,255,0.92)", borderRadius: 999,
  },
  orderBadge: {
    position: "absolute", top: 4, left: 4,
    backgroundColor: "rgba(0,0,0,0.65)",
    borderRadius: 10, width: 22, height: 22,
    alignItems: "center", justifyContent: "center",
  },
  orderBadgeText: { color: COLORS.white, fontSize: 11, fontWeight: "700" },
  coverBadge: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    backgroundColor: COLORS.primary,
    alignItems: "center", paddingVertical: 4,
  },
  coverBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: "600" },

  fieldLabel: { fontSize: 13, fontWeight: "700", color: COLORS.gray[700], marginBottom: SPACING[2], marginTop: SPACING[4] },
  inputWrapper: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: COLORS.gray[50],
    borderWidth: 1.5, borderColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.lg, height: 50,
    paddingHorizontal: SPACING[3],
  },
  inputWrapperError: { borderColor: COLORS.error, backgroundColor: COLORS.errorLighter },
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
  textAreaFooter: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: SPACING[1] },
  charCount: { fontSize: 11, color: COLORS.gray[400] },
  charCountWarn: { color: COLORS.warning },
  fieldError: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 5 },
  fieldErrorText: { color: COLORS.error, fontSize: 12, fontWeight: "500" },

  publishFooter: { marginTop: SPACING[2] },
  publishFooterBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: SPACING[2],
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xl, height: 56,
    ...SHADOWS.lg,
    shadowColor: COLORS.primary,
  },
  publishFooterText: { color: COLORS.white, fontSize: 16, fontWeight: "800" },
});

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
import { useRouter, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "@context/AuthContext";
import { 
  getCategories, 
  getProductById, 
  updateProduct, 
  addProductImage, 
  deleteProductImage 
} from "@services/products";
import type { CategoryApi } from "@/types";
import { useAppAlert } from "@context/AppAlertContext";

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
  stock: string;
  description: string;
  images: ImageItem[];
}

export const EditListingScreen = () => {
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
    stock: "",
    description: "",
    images: [],
  });
  const [showCategories, setShowCategories] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const [cats, product] = await Promise.all([
        getCategories(),
        getProductById(id)
      ]);
      setCategories(cats);
      
      const foundCategory = cats.find(c => c.title === product.category);
      
      setForm({
        name: product.name,
        categoryId: foundCategory ? String(foundCategory.id) : "",
        price: String(product.price),
        stock: String(product.stock),
        description: product.description,
        images: product.images.map(uri => ({ uri, isExisting: true })),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar la información");
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getCategoryName = (categoryId: string) => {
    return categories.find((c) => String(c.id) === categoryId)?.title || "Seleccioná una categoría";
  };

  const updateField = (field: keyof ListingForm, value: string) => {
    setForm({ ...form, [field]: value });
  };

  const priceNum = parseFloat(form.price) || 0;
  const stockNum = parseInt(form.stock, 10) || 0;

  const isFormValid =
    form.name.trim().length > 0 &&
    form.categoryId.length > 0 &&
    priceNum > 0 &&
    form.stock.trim().length > 0 &&
    stockNum >= 0 &&
    form.description.trim().length > 0 &&
    form.images.length > 0;

  const handleSave = async () => {
    if (!isFormValid || !id) {
      showAlert({ type: "warning", title: "Campos incompletos", message: "Por favor completá todos los campos antes de guardar" });
      return;
    }

    setIsSaving(true);
    try {
      await updateProduct(id, {
        title: form.name,
        description: form.description,
        price: priceNum,
        stock: stockNum,
        categoryId: parseInt(form.categoryId, 10),
      });

      showAlert({ type: "success", title: "Cambios guardados", message: "La publicación se actualizó correctamente" });
      router.back();
    } catch (err) {
      showAlert({
        type: "error",
        title: "Error al guardar",
        message: err instanceof Error ? err.message : "No se pudieron guardar los cambios",
      });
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
      setIsSaving(true);
      try {
        await addProductImage(id, {
          uri: asset.uri,
          name: asset.fileName || `image-${Date.now()}.jpg`,
          type: asset.mimeType || "image/jpeg",
        });
        // Reload to get the new filenames from server
        await loadData();
      } catch (err) {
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
        setForm(prev => ({
          ...prev,
          images: prev.images.filter((_, i) => i !== index)
        }));
      } catch (err) {
        showAlert({ type: "error", title: "Error", message: "No se pudo eliminar la imagen" });
      } finally {
        setIsSaving(false);
      }
    } else {
      setForm(prev => ({
        ...prev,
        images: prev.images.filter((_, i) => i !== index)
      }));
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#c2410c" />
        <Text style={styles.loadingText}>Cargando información...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle-outline" size={48} color="#dc2626" />
        <Text style={styles.errorTextText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadData}>
           <Text style={styles.retryButtonText}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="light" backgroundColor="#c2410c" />

      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            disabled={isSaving}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Editar publicación</Text>
          <TouchableOpacity
            style={[styles.saveChip, isSaving && styles.saveChipDisabled]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={styles.saveChipText}>Guardar</Text>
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
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Fotos del producto</Text>
          <View style={styles.imagesRowContainer}>
             <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dragglistContent}>
                {form.images.length < MAX_IMAGES && (
                   <TouchableOpacity
                     style={styles.addImageBox}
                     onPress={handleAddImage}
                     disabled={isSaving}
                   >
                     <Ionicons name="images-outline" size={24} color="#000000" />
                     <Text style={styles.addImageText}>Agregar</Text>
                   </TouchableOpacity>
                )}
                {form.images.map((img, index) => (
                  <View key={img.uri + index} style={styles.imagePreview}>
                    <Image source={{ uri: img.uri }} style={styles.previewImage} resizeMode="cover" />
                    <TouchableOpacity
                      style={styles.removeImageButton}
                      onPress={() => handleRemoveImage(index)}
                      disabled={isSaving}
                    >
                      <Ionicons name="close-circle" size={20} color="#b91c1c" />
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
        </View>

        <View style={styles.section}>
          <Text style={styles.fieldLabel}>Nombre del producto</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={form.name}
              onChangeText={(t) => updateField("name", t)}
              editable={!isSaving}
            />
          </View>

          <Text style={styles.fieldLabel}>Categoría</Text>
          <TouchableOpacity
            style={styles.selectContainer}
            onPress={() => setShowCategories(!showCategories)}
            disabled={isSaving}
          >
            <Text style={styles.selectText}>{getCategoryName(form.categoryId)}</Text>
            <Ionicons name={showCategories ? "chevron-up" : "chevron-down"} size={14} color="#78716c" />
          </TouchableOpacity>
          
          {showCategories && (
            <View style={styles.dropdown}>
              <ScrollView style={styles.dropdownScroll} nestedScrollEnabled>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={String(cat.id)}
                    style={[styles.dropdownItem, form.categoryId === String(cat.id) && styles.dropdownItemActive]}
                    onPress={() => {
                      updateField("categoryId", String(cat.id));
                      setShowCategories(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, form.categoryId === String(cat.id) && styles.dropdownItemTextActive]}>
                      {cat.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Precio ($)</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  value={form.price}
                  onChangeText={(t) => updateField("price", t.replace(/[^0-9.]/g, ""))}
                  keyboardType="decimal-pad"
                  editable={!isSaving}
                />
              </View>
            </View>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Stock</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  value={form.stock}
                  onChangeText={(t) => updateField("stock", t.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                  editable={!isSaving}
                />
              </View>
            </View>
          </View>

          <Text style={styles.fieldLabel}>Descripción</Text>
          <View style={styles.textAreaContainer}>
            <TextInput
              style={styles.textArea}
              value={form.description}
              onChangeText={(t) => updateField("description", t.slice(0, MAX_DESCRIPTION))}
              multiline
              textAlignVertical="top"
              editable={!isSaving}
            />
            <Text style={styles.charCount}>{form.description.length} / {MAX_DESCRIPTION}</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fef3c7" },
  topSafeArea: { backgroundColor: "#c2410c" },
  header: {
    backgroundColor: "#c2410c",
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  backButton: { width: 22, height: 22, alignItems: "center", justifyContent: "center" },
  headerTitle: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
  saveChip: { backgroundColor: "rgba(254, 243, 199, 0.31)", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 6 },
  saveChipDisabled: { opacity: 0.6 },
  saveChipText: { color: "#ffffff", fontSize: 14, fontWeight: "400" },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  section: { backgroundColor: "#fef3c7", paddingHorizontal: 14, paddingTop: 18, paddingBottom: 10 },
  sectionLabel: { color: "#1c1917", fontSize: 11, fontWeight: "600", marginBottom: 12 },
  imagesRowContainer: { height: 110 },
  dragglistContent: { gap: 12, paddingRight: 16 },
  addImageBox: { width: 110, height: 110, borderWidth: 1, borderColor: "#000000", borderStyle: "dashed", borderRadius: 8, alignItems: "center", justifyContent: "center", gap: 4, backgroundColor: "#fef3c7", marginRight: 12 },
  addImageText: { color: "#000000", fontSize: 12, fontWeight: "600" },
  imagePreview: { width: 110, height: 110, borderRadius: 8, backgroundColor: "#f5f5f4", borderWidth: 1, borderColor: "#e7e5e4", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", marginRight: 12 },
  previewImage: { width: "100%", height: "100%" },
  removeImageButton: { position: "absolute", top: 4, right: 4, backgroundColor: "rgba(255, 255, 255, 0.9)", borderRadius: 999 },
  coverBadge: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "#c2410c", borderBottomLeftRadius: 7, borderBottomRightRadius: 7, alignItems: "center", paddingVertical: 4 },
  coverBadgeText: { color: "#ffffff", fontSize: 10, fontWeight: "500" },
  fieldLabel: { color: "#1c1917", fontSize: 11, fontWeight: "600", marginTop: 18, marginBottom: 10 },
  inputContainer: { backgroundColor: "#f9f9f9", borderWidth: 1, borderColor: "#e7e5e4", borderRadius: 6, height: 45, flexDirection: "row", alignItems: "center", paddingHorizontal: 16 },
  input: { flex: 1, fontSize: 11, color: "#1c1917", height: "100%" },
  selectContainer: { backgroundColor: "#f9f9f9", borderWidth: 1, borderColor: "#e7e5e4", borderRadius: 6, height: 45, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  selectText: { fontSize: 11, color: "#1c1917" },
  dropdown: { backgroundColor: "#ffffff", borderWidth: 1, borderColor: "#e7e5e4", borderRadius: 6, marginTop: 4, overflow: "hidden" },
  dropdownScroll: { maxHeight: 180 },
  dropdownItem: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  dropdownItemActive: { backgroundColor: "#fef3c7" },
  dropdownItemText: { fontSize: 14, color: "#1c1917" },
  dropdownItemTextActive: { color: "#c2410c", fontWeight: "600" },
  row: { flexDirection: "row", gap: 12 },
  halfField: { flex: 1 },
  textAreaContainer: { backgroundColor: "#f9f9f9", borderWidth: 1, borderColor: "#e7e5e4", borderRadius: 6, minHeight: 140, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  textArea: { flex: 1, fontSize: 11, color: "#1c1917", minHeight: 100 },
  charCount: { color: "#78716c", fontSize: 11, textAlign: "right" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#fef3c7", padding: 20 },
  loadingText: { marginTop: 12, color: "#7c2d12", fontWeight: "600" },
  errorTextText: { color: "#dc2626", fontSize: 14, textAlign: "center", marginTop: 12, marginBottom: 20 },
  retryButton: { backgroundColor: "#c2410c", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  retryButtonText: { color: "#ffffff", fontWeight: "700" },
});

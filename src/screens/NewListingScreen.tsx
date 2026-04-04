import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

const CATEGORIES = [
  "Electrónica",
  "Ropa",
  "Hogar",
  "Deportes",
  "Libros",
  "Juguetes",
  "Electro",
  "Moda",
  "Accesorios",
];

const MAX_DESCRIPTION = 500;
const MAX_IMAGES = 6;

interface ListingForm {
  name: string;
  category: string;
  price: string;
  stock: string;
  description: string;
  images: string[];
}

export const NewListingScreen = () => {
  const router = useRouter();
  const [form, setForm] = useState<ListingForm>({
    name: "",
    category: "",
    price: "",
    stock: "",
    description: "",
    images: [],
  });
  const [showCategories, setShowCategories] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const updateField = (field: keyof ListingForm, value: string) => {
    setForm({ ...form, [field]: value });
  };

  const priceNum = parseFloat(form.price) || 0;
  const stockNum = parseInt(form.stock, 10) || 0;

  const errors = {
    name: submitted && form.name.trim().length === 0,
    category: submitted && form.category.length === 0,
    price: submitted && priceNum <= 0,
    stock: submitted && (form.stock.trim().length === 0 || stockNum < 0),
    description: submitted && form.description.trim().length === 0,
    images: submitted && form.images.length === 0,
  };

  const isFormValid =
    form.name.trim().length > 0 &&
    form.category.length > 0 &&
    priceNum > 0 &&
    form.stock.trim().length > 0 &&
    stockNum >= 0 &&
    form.description.trim().length > 0;

  const handlePublish = () => {
    setSubmitted(true);
    if (!isFormValid) return;
    // TODO: enviar publicación a la API
    router.back();
  };

  const handleAddImage = () => {
    if (form.images.length >= MAX_IMAGES) return;
    // TODO: abrir picker de imágenes
    // Por ahora simula agregar un placeholder
    setForm({ ...form, images: [...form.images, `img-${form.images.length + 1}`] });
  };

  const handleRemoveImage = (index: number) => {
    setForm({ ...form, images: form.images.filter((_, i) => i !== index) });
  };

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
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nueva publicación</Text>
          <TouchableOpacity
            style={styles.publishChip}
            onPress={handlePublish}
          >
            <Text style={styles.publishChipText}>Publicar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Fotos del producto */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Fotos del producto</Text>
          <View style={styles.imagesRow}>
            {/* Add image button */}
            {form.images.length < MAX_IMAGES && (
              <TouchableOpacity
                style={styles.addImageBox}
                onPress={handleAddImage}
              >
                <Ionicons name="images-outline" size={22} color="#000000" />
                <Text style={styles.addImageText}>Agregar</Text>
              </TouchableOpacity>
            )}

            {/* Image previews */}
            {form.images.map((img, index) => (
              <View key={img} style={styles.imagePreview}>
                <Ionicons name="image-outline" size={28} color="#d6d3d1" />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => handleRemoveImage(index)}
                >
                  <Ionicons name="close-circle" size={18} color="#b91c1c" />
                </TouchableOpacity>
                {index === 0 && (
                  <View style={styles.coverBadge}>
                    <Text style={styles.coverBadgeText}>Portada</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
          {errors.images && (
            <Text style={styles.helperError}>Agregá una imagen para continuar</Text>
          )}
        </View>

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
            />
            {errors.name && (
              <Ionicons name="alert-circle" size={20} color="#c2410c" style={styles.inputIcon} />
            )}
          </View>

          <Text style={styles.fieldLabel}>Categoría</Text>
          <TouchableOpacity
            style={[styles.selectContainer, errors.category && styles.inputError]}
            onPress={() => setShowCategories(!showCategories)}
          >
            <Text
              style={[
                styles.selectText,
                !form.category && styles.selectPlaceholder,
              ]}
            >
              {form.category || "Seleccioná una categoría"}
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
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.dropdownItem,
                      form.category === cat && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      updateField("category", cat);
                      setShowCategories(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        form.category === cat && styles.dropdownItemTextActive,
                      ]}
                    >
                      {cat}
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
  imagesRow: {
    flexDirection: "row",
    gap: 10,
    flexWrap: "wrap",
  },
  addImageBox: {
    width: 80,
    height: 80,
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
    fontSize: 11,
    fontWeight: "600",
  },
  imagePreview: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: "#f5f5f4",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  removeImageButton: {
    position: "absolute",
    top: -6,
    right: -6,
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
    paddingVertical: 2,
  },
  coverBadgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "400",
  },
  helperError: {
    color: "#c2410c",
    fontSize: 11,
    marginTop: 8,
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

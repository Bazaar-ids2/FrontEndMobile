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
import { useRouter, useLocalSearchParams } from "expo-router";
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

// TODO: reemplazar con fetch por id
const MOCK_LISTING = {
  id: "1",
  name: "Zapatillas Nike Sb Malor Te Para Hombre Marrón 201",
  category: "Moda",
  price: "169999",
  stock: "201",
  description:
    "¡Rompe estas zapatillas! Diseñado para patinadores principiantes, los SB Malor están hechos para soportar largas horas de práctica mientras perfeccionas tus habilidades. Las capas de gamuza y lona ayudan a hacer que sean duraderos y la suela combina un patrón de espiguilla con el patrón circular de los Air Force 1 para ayudar a resaltar tanto el agarre como el movimiento. Póntelos, los Malor están listos para que los destroces.",
  images: ["existing-1"],
};

interface ListingForm {
  name: string;
  category: string;
  price: string;
  stock: string;
  description: string;
  images: string[];
}

export const EditListingScreen = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  // TODO: fetch listing data by id from API
  const listing = { ...MOCK_LISTING, id: id ?? MOCK_LISTING.id };

  const [form, setForm] = useState<ListingForm>({
    name: listing.name,
    category: listing.category,
    price: listing.price,
    stock: listing.stock,
    description: listing.description,
    images: listing.images,
  });
  const [showCategories, setShowCategories] = useState(false);

  const updateField = (field: keyof ListingForm, value: string) => {
    setForm({ ...form, [field]: value });
  };

  const priceNum = parseFloat(form.price) || 0;
  const stockNum = parseInt(form.stock, 10);

  const handleSave = () => {
    if (
      form.name.trim().length === 0 ||
      form.category.length === 0 ||
      priceNum <= 0 ||
      isNaN(stockNum) ||
      stockNum < 0 ||
      form.images.length === 0
    ) {
      return;
    }
    // TODO: enviar cambios a la API para listing.id
    router.back();
  };

  const handleAddImage = () => {
    if (form.images.length >= MAX_IMAGES) return;
    // TODO: abrir picker de imágenes
    setForm({ ...form, images: [...form.images, `img-${form.images.length + 1}`] });
  };

  const handleRemoveImage = (index: number) => {
    if (form.images.length <= 1) return;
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
          <Text style={styles.headerTitle}>Editar publicación</Text>
          <TouchableOpacity
            style={styles.saveChip}
            onPress={handleSave}
          >
            <Text style={styles.saveChipText}>Guardar</Text>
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
            {form.images.length < MAX_IMAGES && (
              <TouchableOpacity
                style={styles.addImageBox}
                onPress={handleAddImage}
              >
                <Ionicons name="images-outline" size={22} color="#000000" />
                <Text style={styles.addImageText}>Agregar</Text>
              </TouchableOpacity>
            )}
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
        </View>

        {/* Form fields */}
        <View style={styles.section}>
          <Text style={styles.fieldLabel}>Nombre del producto</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={form.name}
              onChangeText={(t) => updateField("name", t)}
            />
          </View>

          <Text style={styles.fieldLabel}>Categoría</Text>
          <TouchableOpacity
            style={styles.selectContainer}
            onPress={() => setShowCategories(!showCategories)}
          >
            <Text style={styles.selectText}>{form.category}</Text>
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

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.fieldLabel}>Precio ($)</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  value={form.price}
                  onChangeText={(t) => updateField("price", t.replace(/[^0-9.]/g, ""))}
                  keyboardType="decimal-pad"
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
                />
              </View>
            </View>
          </View>

          <Text style={styles.fieldLabel}>Descripción</Text>
          <View style={styles.textAreaContainer}>
            <TextInput
              style={styles.textArea}
              value={form.description}
              onChangeText={(t) =>
                updateField("description", t.slice(0, MAX_DESCRIPTION))
              }
              multiline
              textAlignVertical="top"
            />
            <Text style={styles.charCount}>
              {form.description.length} / {MAX_DESCRIPTION}
            </Text>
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
    height: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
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
  saveChip: {
    backgroundColor: "rgba(254, 243, 199, 0.31)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  saveChipText: {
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
  input: {
    flex: 1,
    fontSize: 11,
    color: "#000000",
    height: "100%",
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
    color: "#000000",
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
    minHeight: 160,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  textArea: {
    flex: 1,
    fontSize: 11,
    color: "#000000",
    minHeight: 120,
  },
  charCount: {
    color: "#78716c",
    fontSize: 11,
    textAlign: "right",
  },
});

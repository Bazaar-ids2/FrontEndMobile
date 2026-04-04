import { useState, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

const MAX_DESCRIPTION = 250;

// TODO: reemplazar con datos de la API
const MOCK_PROFILE = {
  name: "Juan García",
  initials: "JG",
  description: "Vendo auriculares y anteojos",
};

export const EditProfileScreen = () => {
  const router = useRouter();
  const [name, setName] = useState(MOCK_PROFILE.name);
  const [description, setDescription] = useState(MOCK_PROFILE.description);
  const [showNameError, setShowNameError] = useState(false);

  const isNameValid = useMemo(() => name.trim().length > 0, [name]);

  const handleSave = () => {
    if (!isNameValid) {
      setShowNameError(true);
      return;
    }
    setShowNameError(false);
    // TODO: guardar cambios via API
    router.back();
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
          <Text style={styles.headerTitle}>Editar perfil</Text>
          <TouchableOpacity
            style={styles.headerChip}
            activeOpacity={0.8}
            onPress={handleSave}
          >
            <Text style={styles.headerChipText}>Guardar</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{MOCK_PROFILE.initials}</Text>
          </View>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.editPhotoText}>Editar foto</Text>
          </TouchableOpacity>
        </View>

        {/* Name */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Nombre</Text>
          <TextInput
            style={[
              styles.textInput,
              showNameError && !isNameValid && styles.textInputError,
            ]}
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (showNameError && t.trim().length > 0) setShowNameError(false);
            }}
            placeholder="Tu nombre"
            placeholderTextColor="#a8a29e"
          />
          {showNameError && !isNameValid && (
            <Text style={styles.fieldError}>El nombre no puede estar vacío</Text>
          )}
        </View>

        {/* Description */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Descripción</Text>
          <View style={styles.textAreaContainer}>
            <TextInput
              style={styles.textArea}
              value={description}
              onChangeText={(text) =>
                text.length <= MAX_DESCRIPTION && setDescription(text)
              }
              placeholder="Contá algo sobre vos o tu negocio"
              placeholderTextColor="#a8a29e"
              multiline
              textAlignVertical="top"
            />
            <Text style={styles.charCounter}>
              {description.length} / {MAX_DESCRIPTION}
            </Text>
          </View>
        </View>
      </ScrollView>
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
  headerChip: {
    backgroundColor: "rgba(254,243,199,0.31)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  headerChipText: {
    color: "#fef3c7",
    fontSize: 13,
    fontWeight: "600",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingBottom: 40,
  },
  avatarSection: {
    alignItems: "center",
    paddingTop: 28,
    paddingBottom: 24,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#fef3c7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  avatarText: {
    color: "#c2410c",
    fontSize: 28,
    fontWeight: "700",
  },
  editPhotoText: {
    color: "#c2410c",
    fontSize: 14,
    fontWeight: "500",
  },
  fieldGroup: {
    marginBottom: 20,
  },
  fieldLabel: {
    color: "#1c1917",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  textInputError: {
    borderColor: "#c2410c",
  },
  fieldError: {
    color: "#c2410c",
    fontSize: 12,
    marginTop: 4,
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#d6d3d1",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: "#1c1917",
    backgroundColor: "#fafaf9",
  },
  textAreaContainer: {
    borderWidth: 1,
    borderColor: "#d6d3d1",
    borderRadius: 10,
    backgroundColor: "#fafaf9",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
    minHeight: 120,
  },
  textArea: {
    fontSize: 14,
    color: "#1c1917",
    flex: 1,
    minHeight: 80,
  },
  charCounter: {
    color: "#a8a29e",
    fontSize: 12,
    textAlign: "right",
    marginTop: 4,
  },
});

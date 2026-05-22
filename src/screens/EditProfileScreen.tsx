import { useState, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@context/AuthContext";
import * as ImagePicker from "expo-image-picker";
import { updateProfile, updateProfilePicture } from "@services/users";
import { useAppAlert } from "@context/AppAlertContext";
import { getInitials, getErrorMessage } from "@utils/index";

const MAX_DESCRIPTION = 500;

export const EditProfileScreen = () => {
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const { showAlert } = useAppAlert();
  
  const [name, setName] = useState(user?.name ?? "");
  const [description, setDescription] = useState(user?.description ?? "");
  const [showNameError, setShowNameError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const isNameValid = useMemo(() => name.trim().length >= 4, [name]);
  const initials = getInitials(user?.name ?? "Usuario");

  const handleSave = async () => {
    if (!isNameValid) {
      setShowNameError(true);
      return;
    }
    
    setIsSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        description: description.trim() || null,
      });
      await refreshUser();
      showAlert({
        type: "success",
        title: "Perfil actualizado",
        message: "Tus cambios se han guardado correctamente.",
      });
      router.back();
    } catch (error: unknown) {
      showAlert({
        type: "error",
        title: "No se pudo actualizar",
        message: getErrorMessage(error, "No se pudo actualizar el perfil. Intentá de nuevo."),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos permiso para acceder a tus fotos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      const selectedUri = result.assets[0].uri;
      uploadImage(selectedUri);
    }
  };

  const uploadImage = async (uri: string) => {
    setIsUploading(true);
    try {
      await updateProfilePicture(uri);
      await refreshUser();
      showAlert({
        type: "success",
        title: "Foto actualizada",
        message: "Tu foto de perfil ha sido actualizada.",
      });
    } catch (error: unknown) {
      showAlert({
        type: "error",
        title: "No se pudo subir la imagen",
        message: getErrorMessage(error, "No se pudo subir la imagen. Intentá de nuevo."),
      });
    } finally {
      setIsUploading(false);
    }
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
            disabled={isSaving}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Editar perfil</Text>
          <TouchableOpacity
            style={styles.headerChip}
            activeOpacity={0.8}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#fef3c7" />
            ) : (
              <Text style={styles.headerChipText}>Guardar</Text>
            )}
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
            {isUploading ? (
              <ActivityIndicator size="large" color="#c2410c" />
            ) : user?.profile_picture_url ? (
              <Image source={{ uri: user.profile_picture_url }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{initials}</Text>
            )}
          </View>
          <TouchableOpacity 
            activeOpacity={0.7} 
            onPress={handlePickImage}
            disabled={isUploading}
          >
            <Text style={styles.editPhotoText}>
              {user?.profile_picture_url ? "Cambiar foto" : "Agregar foto"}
            </Text>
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
              if (showNameError && t.trim().length >= 4) setShowNameError(false);
            }}
            placeholder="Tu nombre"
            placeholderTextColor="#a8a29e"
            editable={!isSaving}
          />
          {showNameError && !isNameValid && (
            <Text style={styles.fieldError}>El nombre debe tener al menos 4 caracteres</Text>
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
              editable={!isSaving}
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
    backgroundColor: "#f59e0b",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  avatarText: {
    color: "#7c2d12",
    fontSize: 28,
    fontWeight: "700",
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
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

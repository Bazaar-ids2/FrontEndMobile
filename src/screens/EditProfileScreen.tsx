import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  ActivityIndicator,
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
import { AppColors } from "@constants/colors";
import { useColors } from "@context/ThemeContext";
import { FadeInImage } from "@components/index";

const MAX_DESCRIPTION = 500;

export const EditProfileScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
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
    if (status !== "granted") {
      showAlert({
        type: "warning",
        title: "Permiso denegado",
        message: "Necesitamos permiso para acceder a tus fotos.",
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      uploadImage(result.assets[0].uri);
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
      <StatusBar style="light" backgroundColor={COLORS.primary} />

      {/* Header naranja */}
      <SafeAreaView edges={["top"]} style={styles.topSafeArea}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.navBtn} onPress={() => router.back()} disabled={isSaving}>
            <Ionicons name="arrow-back" size={20} color={COLORS.white} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Editar perfil</Text>

          <TouchableOpacity
            style={[styles.saveChip, isSaving && styles.saveChipDisabled]}
            activeOpacity={0.8}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Text style={styles.saveChipText}>Guardar</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Avatar hero dentro del header naranja */}
        <View style={styles.avatarHero}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              {isUploading ? (
                <ActivityIndicator size="large" color={COLORS.primary} />
              ) : user?.profile_picture_url ? (
                <FadeInImage source={{ uri: user.profile_picture_url }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
            </View>
          </View>

          <TouchableOpacity
            style={styles.changePhotoBtn}
            activeOpacity={0.8}
            onPress={handlePickImage}
            disabled={isUploading}
          >
            <Ionicons name="camera-outline" size={14} color={COLORS.white} />
            <Text style={styles.changePhotoBtnText}>
              {user?.profile_picture_url ? "Cambiar foto" : "Agregar foto"}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Nombre */}
        <Text style={styles.groupLabel}>Nombre</Text>
        <View style={styles.fieldCard}>
          <TextInput
            style={[styles.textInput, showNameError && !isNameValid && styles.textInputError]}
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (showNameError && t.trim().length >= 4) setShowNameError(false);
            }}
            placeholder="Tu nombre completo"
            placeholderTextColor={COLORS.gray[400]}
            editable={!isSaving}
            selectionColor={COLORS.primary}
          />
        </View>
        {showNameError && !isNameValid && (
          <Text style={styles.fieldError}>El nombre debe tener al menos 4 caracteres</Text>
        )}

        {/* Descripción */}
        <Text style={[styles.groupLabel, { marginTop: 20 }]}>Descripción</Text>
        <View style={styles.fieldCard}>
          <TextInput
            style={styles.textArea}
            value={description}
            onChangeText={(text) => text.length <= MAX_DESCRIPTION && setDescription(text)}
            placeholder="Contá algo sobre vos o tu negocio..."
            placeholderTextColor={COLORS.gray[400]}
            multiline
            textAlignVertical="top"
            editable={!isSaving}
            selectionColor={COLORS.primary}
          />
          <View style={styles.charCounterRow}>
            <View
              style={[
                styles.charBar,
                { width: `${(description.length / MAX_DESCRIPTION) * 100}%` },
              ]}
            />
            <Text style={styles.charCounter}>
              {description.length}/{MAX_DESCRIPTION}
            </Text>
          </View>
        </View>

        {/* Guardar button grande abajo */}
        <TouchableOpacity
          style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
          activeOpacity={0.85}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.white} />
              <Text style={styles.saveButtonText}>Guardar cambios</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topSafeArea: {
    backgroundColor: COLORS.primary,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: COLORS.primary,
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  saveChip: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 7,
    minWidth: 72,
    alignItems: "center",
  },
  saveChipDisabled: {
    opacity: 0.6,
  },
  saveChipText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "700",
  },

  // Avatar hero
  avatarHero: {
    backgroundColor: COLORS.primary,
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 28,
  },
  avatarRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.warningLight,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  avatarText: {
    color: COLORS.primaryDarker,
    fontSize: 28,
    fontWeight: "800",
  },
  changePhotoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  changePhotoBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "600",
  },

  // Scroll
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 40,
  },

  // Fields
  groupLabel: {
    color: COLORS.primaryDark,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 8,
    marginLeft: 4,
    opacity: 0.6,
  },
  fieldCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: "hidden",
  },
  textInput: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.gray[900],
  },
  textInputError: {
    borderWidth: 1.5,
    borderColor: COLORS.error,
  },
  fieldError: {
    color: COLORS.error,
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
    fontWeight: "500",
  },
  textArea: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    fontSize: 15,
    color: COLORS.gray[900],
    minHeight: 120,
  },
  charCounterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  charBar: {
    height: 3,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    flex: 0,
    opacity: 0.5,
    maxWidth: 80,
  },
  charCounter: {
    color: COLORS.gray[400],
    fontSize: 11,
    fontWeight: "500",
  },

  // Save button
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 15,
    marginTop: 28,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  saveButtonDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
});

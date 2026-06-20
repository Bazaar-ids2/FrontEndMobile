import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useAuth } from '@context/AuthContext';
import { useAppAlert } from '@context/AppAlertContext';
import { TextInput, Button } from '@components/index';
import { ThemeSelector } from '@components/ThemeSelector';
import { AppColors } from '@constants/colors';
import { useColors } from '@context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { authenticateAsync, hasHardwareAsync, isEnrolledAsync } from 'expo-local-authentication';


export const SecurityScreen = () => {
  const COLORS = useColors();
  const styles = makeStyles(COLORS);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const { setupDevicePin, hasPin, setupBiometric, hasBiometric } = useAuth();
  const { showAlert } = useAppAlert();
  const router = useRouter();

  useEffect(() => {
    const checkBiometric = async () => {
      const hasHardware = await hasHardwareAsync();
      const isEnrolled = await isEnrolledAsync();
      setIsBiometricAvailable(hasHardware && isEnrolled);
    };
    checkBiometric();
  }, []);


  const handleSetupPin = async () => {
    if (pin.length < 6) {
      showAlert({ type: 'error', title: 'Error', message: 'El PIN debe tener al menos 6 dígitos.' });
      return;
    }
    if (pin !== confirmPin) {
      showAlert({ type: 'error', title: 'Error', message: 'Los PINs no coinciden.' });
      return;
    }
    if (!/^\d+$/.test(pin)) {
      showAlert({ type: 'error', title: 'Error', message: 'El PIN solo debe contener números.' });
      return;
    }

    setIsLoading(true);
    try {
      await setupDevicePin(pin);
      showAlert({ type: 'success', title: 'Éxito', message: 'PIN configurado correctamente.' });
      router.back();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'No se pudo configurar el PIN.';
      showAlert({ type: 'error', title: 'Error', message: errorMessage });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetupBiometric = async () => {
    setIsBiometricLoading(true);
    try {
      const result = await authenticateAsync({ promptMessage: 'Verificá tu identidad para activar biometría' });
      if (!result.success) {
        showAlert({ type: 'error', title: 'Error', message: 'No se pudo verificar tu identidad biométrica.' });
        return;
      }
      await setupBiometric();
      showAlert({ type: 'success', title: 'Éxito', message: 'Biometría configurada correctamente.' });
      router.back();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'No se pudo configurar la biometría.';
      showAlert({ type: 'error', title: 'Error', message: errorMessage });
    } finally {
      setIsBiometricLoading(false);
    }
  };


  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.navBtn}>
            <Ionicons name="arrow-back" size={20} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Ajustes</Text>
          <View style={{ width: 38 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Apariencia / Tema */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Apariencia</Text>
          <Text style={styles.cardDescription}>
            Elegí cómo se ve la app. "Sistema" sigue automáticamente el tema de tu celular.
          </Text>
          <ThemeSelector />
        </View>

        {/* Seguridad / PIN */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>PIN de dispositivo</Text>
          <Text style={styles.cardDescription}>
            {hasPin
              ? 'Ya tienes un PIN configurado para este dispositivo. Puedes cambiarlo ingresando uno nuevo.'
              : 'Configura un PIN para iniciar sesión rápidamente desde este dispositivo sin ingresar tu contraseña.'}
          </Text>

          <TextInput
            label="Nuevo PIN (mínimo 6 dígitos)"
            placeholder="Ej: 123456"
            value={pin}
            onChangeText={setPin}
            keyboardType="number-pad"
            maxLength={10}
            secureTextEntry
            icon="lock-closed-outline"
          />

          <TextInput
            label="Confirmar PIN"
            placeholder="Repite el PIN"
            value={confirmPin}
            onChangeText={setConfirmPin}
            keyboardType="number-pad"
            maxLength={10}
            secureTextEntry
            icon="lock-closed-outline"
          />

          <Button
            text={hasPin ? "Cambiar PIN" : "Configurar PIN"}
            onPress={handleSetupPin}
            loading={isLoading}
            fullWidth
            style={styles.button}
          />
        </View>
        {isBiometricAvailable && (
          <View style={[styles.card, { marginTop: 16 }]}>
            <Text style={styles.cardTitle}>Biometría</Text>
            <Text style={styles.cardDescription}>
              {hasBiometric
                ? 'Ya tenés biometría configurada en este dispositivo. Podés reconfigurarla.'
                : 'Activá el ingreso con huella dactilar o Face ID para un acceso más rápido.'}
            </Text>
            <Button
              text={hasBiometric ? 'Reconfigurar biometría' : 'Activar biometría'}
              onPress={handleSetupBiometric}
              loading={isBiometricLoading}
              fullWidth
              style={styles.button}
            />
          </View>
        )}

      </ScrollView>
    </View>
  );
};

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.primary,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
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
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 20,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 20,
    lineHeight: 20,
  },
  button: {
    marginTop: 8,
  },
});

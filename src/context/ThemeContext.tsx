import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from 'react';
import { useColorScheme } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  AppColors,
  ColorSchemeName,
  getColors,
} from '@constants/colors';

/**
 * Preferencia de tema del usuario:
 * - 'system': sigue el tema del celular (claro/oscuro automático).
 * - 'light' / 'dark': el usuario fuerza uno.
 */
export type ThemeMode = 'system' | 'light' | 'dark';

const THEME_MODE_KEY = 'theme_mode';

interface ThemeContextType {
  /** Preferencia elegida por el usuario. */
  mode: ThemeMode;
  /** Esquema efectivo ya resuelto ('light' | 'dark'). */
  scheme: ColorSchemeName;
  isDark: boolean;
  /** Paleta de colores correspondiente al esquema actual. */
  colors: AppColors;
  setMode: (mode: ThemeMode) => void;
  /** Alterna entre claro y oscuro (deja de seguir al sistema). */
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const systemScheme = useColorScheme(); // 'light' | 'dark' | null
  const [mode, setModeState] = useState<ThemeMode>('system');

  // Cargar la preferencia persistida (si existe) al iniciar.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(THEME_MODE_KEY);
        if (
          active &&
          (stored === 'light' || stored === 'dark' || stored === 'system')
        ) {
          setModeState(stored);
        }
      } catch (e) {
        if (__DEV__) {
          console.debug('[ThemeContext] No se pudo leer la preferencia de tema', e);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback((next: ThemeMode) => {
    SecureStore.setItemAsync(THEME_MODE_KEY, next).catch((e) => {
      if (__DEV__) {
        console.debug('[ThemeContext] No se pudo guardar la preferencia de tema', e);
      }
    });
  }, []);

  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next);
      persist(next);
    },
    [persist]
  );

  // Esquema efectivo: si la preferencia es 'system', se usa el del celular.
  const scheme: ColorSchemeName =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const colors = useMemo(() => getColors(scheme), [scheme]);

  const toggleTheme = useCallback(() => {
    // Alternar fija un valor explícito (deja de seguir al sistema).
    setMode(scheme === 'dark' ? 'light' : 'dark');
  }, [scheme, setMode]);

  const value = useMemo<ThemeContextType>(
    () => ({
      mode,
      scheme,
      isDark: scheme === 'dark',
      colors,
      setMode,
      toggleTheme,
    }),
    [mode, scheme, colors, setMode, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

/** Atajo para obtener sólo la paleta de colores del tema actual. */
export const useColors = (): AppColors => useTheme().colors;

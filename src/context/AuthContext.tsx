import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { AUTH_TOKEN_KEY, REFRESH_TOKEN_KEY, DEVICE_TOKEN_KEY, BIOMETRIC_TOKEN_KEY } from '@constants/index';
import { apiClient } from '@services/api';
import { AuthUser, LoginResponse } from '@/types';
import { getCurrentUser, loginWithPin as loginWithPinService, setupPin as setupPinService, setupBiometric as setupBiometricService, loginWithBiometric as loginWithBiometricService } from '@services/users';
import { decodeJwt } from '@utils/index';
import { API_ENDPOINTS } from '@constants/index';
import { authEventEmitter } from '@services/authEvents';
import { useAppAlert } from './AppAlertContext';

interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithPin: (pin: string) => Promise<void>;
  loginWithBiometric: () => Promise<void>;
  loginWithToken: (access_token: string, refresh_token?: string, emailFallback?: string) => Promise<void>;
  setupDevicePin: (pin: string) => Promise<void>;
  setupBiometric: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (data: Partial<AuthUser>) => Promise<void>;
  isLoading: boolean;
  hasPin: boolean;
  hasBiometric: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasPin, setHasPin] = useState(false);
  const [hasBiometric, setHasBiometric] = useState(false);
  const { showAlert } = useAppAlert();

  useEffect(() => {
    const unsubscribe = authEventEmitter.on('logout', async () => {
      await logout();
      showAlert({
        type: 'warning',
        title: 'Sesión expirada',
        message: 'Tu sesión ha expirado por seguridad. Por favor, inicia sesión de nuevo.',
      });
    });

    return () => {
      unsubscribe();
    };
  }, [showAlert]);

  useEffect(() => {
    const loadStorageData = async () => {
      try {
        const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
        const storedUser = await SecureStore.getItemAsync('user_data');
        const deviceToken = await SecureStore.getItemAsync(DEVICE_TOKEN_KEY);
        const biometricToken = await SecureStore.getItemAsync(BIOMETRIC_TOKEN_KEY);
        
        setHasBiometric(!!biometricToken);
        setHasPin(!!deviceToken);

        if (token && storedUser) {
          const parsed = JSON.parse(storedUser) as AuthUser;
          // If stored user has no id, try to recover it from the JWT
          if (!parsed.id) {
            const payload = decodeJwt(token);
            const recoveredId = payload?.sub ?? payload?.id ?? payload?.userId ?? payload?.user_id ?? payload?.uid;
            if (recoveredId) {
              parsed.id = Number(recoveredId);
              await SecureStore.setItemAsync('user_data', JSON.stringify(parsed));
            }
          }
          setIsAuthenticated(true);
          setUser(parsed);
          console.log('[AuthContext] App loaded. Current User ID:', parsed.id);
        } else {
          console.log('[AuthContext] App loaded. No user session found.');
        }
      } catch (e) {
        if (__DEV__) {
          console.debug('Failed to load auth data', e);
        }
      } finally {
        setIsLoading(false);
      }
    };

    loadStorageData();
  }, []);

  /**
   * Saves a token and fetches/stores user data.
   * Shared between email/password login and federated (Google) login.
   */
  const loginWithToken = async (access_token: string, refresh_token?: string, emailFallback?: string) => {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, access_token);
    if (refresh_token) {
      await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refresh_token);
    }

    let userData: AuthUser;
    try {
      const apiUserData = await getCurrentUser();
      userData = {
        id: apiUserData.id,
        email: apiUserData.email,
        name: apiUserData.name,
        description: apiUserData.description,
        profile_picture_url: apiUserData.profile_picture_url,
        is_admin: apiUserData.is_admin,
        is_blocked: apiUserData.is_blocked,
      };
    } catch (e) {
      if (__DEV__) {
        console.warn('[AuthContext] Profile fetch failed, using JWT fallback:', e);
      }
      const decoded = decodeJwt(access_token);
      const emailFromToken = typeof decoded?.email === 'string' ? decoded.email : null;
      userData = {
        id: decoded?.sub ? Number(decoded.sub) : 0,
        email: emailFromToken || emailFallback || '',
        name: emailFromToken ? emailFromToken.split('@')[0] : 'Usuario',
        profile_picture_url: null,
        is_admin: false,
        is_blocked: false,
      };
    }

    await SecureStore.setItemAsync('user_data', JSON.stringify(userData));
    setIsAuthenticated(true);
    setUser(userData);
  };

  const login = async (email: string, password: string) => {
    try {
      if (__DEV__) console.log('[AuthContext] Attempting login for:', email);
      const response = await apiClient.post<LoginResponse>(API_ENDPOINTS.login, { email, password });

      // No logueamos response.data: contiene el token (fuga de seguridad).
      if (__DEV__) console.log('[AuthContext] Login response status:', response.status);

      const { access_token, refresh_token } = response.data;

      if (!access_token || typeof access_token !== 'string') {
        throw new Error('No se recibió un token válido del servidor');
      }

      await loginWithToken(access_token, refresh_token, email);
    } catch (error: unknown) {
      if (__DEV__) {
        type LoggableError = {
          message?: string;
          status?: number;
          response?: {
            data?: unknown;
            status?: number;
          };
        };
        const err = error as LoggableError;
        console.error('[AuthContext] Login failed:', {
          message: err.message,
          serverStatus: err.status ?? err.response?.status,
          serverResponse: err.response?.data ?? (err.status ? 'Check [API ERROR DEBUG] above' : undefined),
        });
      }
      throw error;
    }
  };

  const loginWithPin = async (pin: string) => {
    try {
      const deviceToken = await SecureStore.getItemAsync(DEVICE_TOKEN_KEY);
      if (!deviceToken) {
        throw new Error('No se encontró un token de dispositivo configurado');
      }

      console.log('[AuthContext] Attempting PIN login');
      const response = await loginWithPinService(deviceToken, pin);
      
      const { access_token, refresh_token } = response;
      await loginWithToken(access_token, refresh_token);
    } catch (error: unknown) {
      if (__DEV__) {
        console.error('[AuthContext] PIN Login failed:', error);
      }
      throw error;
    }
  };

  const loginWithBiometric = async () => {
    const biometricToken = await SecureStore.getItemAsync(BIOMETRIC_TOKEN_KEY);
    if (!biometricToken) throw new Error('No hay biometría configurada en este dispositivo');
    const response = await loginWithBiometricService(biometricToken);
    await loginWithToken(response.access_token, response.refresh_token);
  };


  const setupDevicePin = async (pin: string) => {
    try {
      console.log('[AuthContext] Setting up device PIN');
      const response = await setupPinService(pin);
      
      const { device_token } = response;
      await SecureStore.setItemAsync(DEVICE_TOKEN_KEY, device_token);
      setHasPin(true);
    } catch (error: unknown) {
      if (__DEV__) {
        console.error('[AuthContext] PIN Setup failed:', error);
      }
      throw error;
    }
  };

  const setupBiometric = async () => {
    const response = await setupBiometricService();
    await SecureStore.setItemAsync(BIOMETRIC_TOKEN_KEY, response.device_token);
    setHasBiometric(true);
  };


  const logout = async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    await SecureStore.deleteItemAsync('user_data');
    setIsAuthenticated(false);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const userData = await getCurrentUser();
      const updatedUser: AuthUser = {
        id: userData.id,
        email: userData.email,
        name: userData.name,
        description: userData.description,
        profile_picture_url: userData.profile_picture_url,
        is_admin: userData.is_admin,
        is_blocked: userData.is_blocked,
      };
      await SecureStore.setItemAsync('user_data', JSON.stringify(updatedUser));
      setUser(updatedUser);
    } catch (e) {
      if (__DEV__) {
        console.error('[AuthContext] refreshUser failed:', e);
      }
    }
  };

  const updateUser = async (data: Partial<AuthUser>) => {
    if (user) {
      const updatedUser = { ...user, ...data };
      await SecureStore.setItemAsync('user_data', JSON.stringify(updatedUser));
      setUser(updatedUser);
    }
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, loginWithPin, loginWithToken, setupDevicePin, logout, refreshUser, updateUser, isLoading, hasPin, hasBiometric, loginWithBiometric, setupBiometric }}>
      {children}
    </AuthContext.Provider>
  );
};


export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

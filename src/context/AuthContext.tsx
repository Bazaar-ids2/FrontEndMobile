import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { AUTH_TOKEN_KEY, API_ENDPOINTS } from '@constants/index';
import { apiClient } from '@services/api';
import { AuthUser } from '@/types';
import { getCurrentUser } from '@services/users';
import { decodeJwt } from '@utils/index';

interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStorageData = async () => {
      try {
        const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
        const storedUser = await SecureStore.getItemAsync('user_data');

        if (token && storedUser) {
          const parsed = JSON.parse(storedUser) as AuthUser;
          // If stored user has no id, try to recover it from the JWT
          if (!parsed.id || parsed.id === '') {
            const payload = decodeJwt(token);
            const recoveredId = payload?.sub ?? payload?.id ?? payload?.userId ?? payload?.user_id;
            if (recoveredId) {
              parsed.id = String(recoveredId);
              await SecureStore.setItemAsync('user_data', JSON.stringify(parsed));
            }
          }
          setIsAuthenticated(true);
          setUser(parsed);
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

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.post(API_ENDPOINTS.login, { email, password });

      const { access_token } = response.data;

      if (!access_token || typeof access_token !== 'string') {
        throw new Error('No se recibió un token válido del servidor');
      }

      await SecureStore.setItemAsync(AUTH_TOKEN_KEY, access_token);

      let userData: AuthUser;
      try {
        // Try to fetch user data if profile endpoint exists
        userData = await getCurrentUser();
      } catch (e) {
        console.warn('[AuthContext] Profile fetch failed, using fallback from JWT:', e);
        // Fallback: extract what we can from JWT
        const decoded = decodeJwt(access_token);
        const emailFromToken = typeof decoded?.email === 'string' ? decoded.email : null;
        userData = {
          id: decoded?.sub ? String(decoded.sub) : 'unknown',
          email: emailFromToken || email,
          name: emailFromToken ? emailFromToken.split('@')[0] : 'Usuario',
          profileImageUrl: null,
        };
      }
      await SecureStore.setItemAsync('user_data', JSON.stringify(userData));

      setIsAuthenticated(true);
      setUser(userData);
    } catch (error) {
      if (__DEV__) {
        console.debug('[AuthContext] Login failed:', error);
      }
      throw error;
    }
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    await SecureStore.deleteItemAsync('user_data');
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout, isLoading }}>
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

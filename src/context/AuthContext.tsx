import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { AUTH_TOKEN_KEY, API_ENDPOINTS } from '@constants/index';
import { apiClient } from '@services/api';
import { AuthUser } from '@/types';

interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Decodes the payload of a JWT without verification (safe — we trust our own backend). */
const decodeJwtPayload = (token: string): Record<string, unknown> | null => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    // Base64url → Base64 → JSON
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
};

/** Extracts a numeric/string user id from multiple possible locations. */
const extractUserId = (
  rawUser: Record<string, unknown>,
  jwtPayload: Record<string, unknown> | null
): string => {
  const fromUser =
    rawUser.id ?? rawUser.userId ?? rawUser.user_id ?? rawUser._id;
  if (fromUser !== undefined && fromUser !== null && fromUser !== '') {
    return String(fromUser);
  }
  if (jwtPayload) {
    const fromJwt =
      jwtPayload.sub ?? jwtPayload.id ?? jwtPayload.userId ?? jwtPayload.user_id;
    if (fromJwt !== undefined && fromJwt !== null && fromJwt !== '') {
      return String(fromJwt);
    }
  }
  return '';
};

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
            const payload = decodeJwtPayload(token);
            console.log('[AuthContext] Recovering id from JWT payload:', JSON.stringify(payload));
            const recoveredId = extractUserId({}, payload);
            if (recoveredId) {
              parsed.id = recoveredId;
              await SecureStore.setItemAsync('user_data', JSON.stringify(parsed));
              console.log('[AuthContext] Recovered user id:', recoveredId);
            }
          }
          setIsAuthenticated(true);
          setUser(parsed);
          console.log('[AuthContext] Loaded stored user:', JSON.stringify(parsed));
        }
      } catch (e) {
        console.error('Failed to load auth data', e);
      } finally {
        setIsLoading(false);
      }
    };

    loadStorageData();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.post(API_ENDPOINTS.login, { email, password });

      const data = response.data as Record<string, unknown>;
      console.log('[AuthContext] Login raw response:', JSON.stringify(data));

      // Support multiple possible token field names from the API
      const token =
        (typeof data.token === 'string' ? data.token : null) ??
        (typeof data.accessToken === 'string' ? data.accessToken : null) ??
        (typeof data.access_token === 'string' ? data.access_token : null) ??
        (typeof data.jwt === 'string' ? data.jwt : null);

      if (!token) {
        throw new Error('No se recibió un token válido del servidor');
      }

      // Decode JWT to use as fallback source for user fields
      const jwtPayload = decodeJwtPayload(token);
      console.log('[AuthContext] JWT payload:', JSON.stringify(jwtPayload));

      // Support user data at top level or nested under `user`
      const rawUser = (typeof data.user === 'object' && data.user !== null
        ? data.user
        : data) as Record<string, unknown>;

      console.log('[AuthContext] Raw user object:', JSON.stringify(rawUser));

      // Extract user id — tries rawUser fields first, then JWT payload
      const userId = extractUserId(rawUser, jwtPayload);

      // Extract name from multiple possible field names
      const userName =
        (typeof rawUser.name === 'string' ? rawUser.name : null) ??
        (typeof rawUser.username === 'string' ? rawUser.username : null) ??
        (typeof rawUser.fullName === 'string' ? rawUser.fullName : null) ??
        (typeof rawUser.displayName === 'string' ? rawUser.displayName : null) ??
        ((typeof rawUser.firstName === 'string' && typeof rawUser.lastName === 'string')
          ? `${rawUser.firstName} ${rawUser.lastName}`.trim()
          : null) ??
        (typeof rawUser.firstName === 'string' ? rawUser.firstName : null) ??
        (typeof jwtPayload?.name === 'string' ? jwtPayload.name : null) ??
        (typeof rawUser.email === 'string' ? rawUser.email : email);

      const userEmail = typeof rawUser.email === 'string' ? rawUser.email : email;
      const profileImageUrl = typeof rawUser.profileImageUrl === 'string'
        ? rawUser.profileImageUrl
        : typeof rawUser.avatar === 'string' ? rawUser.avatar : null;

      const userData: AuthUser = {
        id: userId,
        name: userName,
        email: userEmail,
        profileImageUrl,
      };

      console.log('[AuthContext] Final user data to store:', JSON.stringify(userData));

      await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
      await SecureStore.setItemAsync('user_data', JSON.stringify(userData));

      setIsAuthenticated(true);
      setUser(userData);
    } catch (error) {
      console.error('[AuthContext] Login failed:', error);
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

import React, { createContext, useContext, useState } from 'react';
import { apiClient } from '@services/api';
import { loginUser } from '@services/auth';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  profileImageUrl: string | null;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = async (email: string, password: string) => {
    const response = await loginUser({
      email,
      password,
    });

    const tokenType = response.token_type?.trim() || 'bearer';
    const normalizedTokenType =
      tokenType.charAt(0).toUpperCase() + tokenType.slice(1).toLowerCase();

    apiClient.defaults.headers.common.Authorization =
      `${normalizedTokenType} ${response.access_token}`;

    const fallbackName = email.includes('@')
      ? email.split('@')[0]
      : 'Usuario';

    setIsAuthenticated(true);
    setUser({
      id: '1',
      email,
      name: fallbackName,
      profileImageUrl: null,
    });
  };

  const logout = async () => {
    delete apiClient.defaults.headers.common.Authorization;
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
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

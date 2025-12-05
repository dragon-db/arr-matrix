import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { apiClient } from '@/api/client';

interface AuthContextType {
  isAuthenticated: boolean;
  username: string | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'arr-matrix-auth';

interface StoredAuth {
  username: string;
  credentials: string; // Base64 encoded credentials
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState<string | null>(null);

  // Check for stored credentials on mount
  useEffect(() => {
    const stored = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (stored) {
      try {
        const auth: StoredAuth = JSON.parse(stored);
        apiClient.setCredentials(auth.credentials);
        setUsername(auth.username);
        setIsAuthenticated(true);
      } catch {
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
      }
    }
  }, []);

  const login = useCallback(async (user: string, pass: string): Promise<boolean> => {
    try {
      const credentials = btoa(`${user}:${pass}`);
      apiClient.setCredentials(credentials);

      // Verify credentials with the server
      const response = await apiClient.post<{ authenticated: boolean }>('/api/auth/login', {
        username: user,
        password: pass,
      });

      if (response.authenticated) {
        const auth: StoredAuth = { username: user, credentials };
        sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
        setUsername(user);
        setIsAuthenticated(true);
        return true;
      }
      
      apiClient.clearCredentials();
      return false;
    } catch {
      apiClient.clearCredentials();
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    apiClient.clearCredentials();
    setUsername(null);
    setIsAuthenticated(false);
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, username, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}


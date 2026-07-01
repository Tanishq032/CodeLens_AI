import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
  githubId: string | null;
  role: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  accessToken: string | null;
  login: () => void;
  logout: () => void;
  clearTokens: () => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_URL = import.meta.env.VITE_API_URL || '';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    localStorage.getItem('codelens-access-token')
  );
  const [isLoading, setIsLoading] = useState(true);

  const setTokens = useCallback((newAccessToken: string, newRefreshToken: string) => {
    localStorage.setItem('codelens-access-token', newAccessToken);
    localStorage.setItem('codelens-refresh-token', newRefreshToken);
    setAccessToken(newAccessToken);
  }, []);

  const clearTokens = useCallback(() => {
    localStorage.removeItem('codelens-access-token');
    localStorage.removeItem('codelens-refresh-token');
    setAccessToken(null);
    setUser(null);
  }, []);

  // Fetch current user profile
  const fetchUser = useCallback(async () => {
    if (!accessToken) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
      } else if (response.status === 401) {
        // Try to refresh token
        const refreshToken = localStorage.getItem('codelens-refresh-token');
        if (refreshToken) {
          const refreshResponse = await fetch(`${API_URL}/api/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
          });

          if (refreshResponse.ok) {
            const tokens = await refreshResponse.json();
            setTokens(tokens.accessToken, tokens.refreshToken);
            // Re-fetch user with new token
            const retryResponse = await fetch(`${API_URL}/api/auth/me`, {
              headers: { Authorization: `Bearer ${tokens.accessToken}` },
            });
            if (retryResponse.ok) {
              const data = await retryResponse.json();
              setUser(data.user);
            }
          } else {
            clearTokens();
          }
        } else {
          clearTokens();
        }
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, setTokens, clearTokens]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = () => {
    window.location.href = `${API_URL}/api/auth/github`;
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('codelens-refresh-token');
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Ignore logout errors
    }
    clearTokens();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        accessToken,
        login,
        logout,
        clearTokens,
        setTokens,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

import { useEffect, useState, useCallback, useMemo, type ReactNode } from 'react';

import { AuthContext } from './AuthContext';
import type { User } from './AuthContext';

import api from '../services/api';
import { createMessageSocket } from '../services/socket';

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [accessToken, setAccessToken] = useState<string | null>(() => {
    return localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
  });

  const [user, setUser] = useState<User | null>(() => {
    const storedUser = localStorage.getItem('user') || sessionStorage.getItem('user');

    if (!storedUser) return null;

    try {
      return JSON.parse(storedUser) as User;
    } catch {
      return null;
    }
  });

  const login = (token: string, loggedInUser: User, rememberMe: boolean) => {
    const storage = rememberMe ? localStorage : sessionStorage;
    const otherStorage = rememberMe ? sessionStorage : localStorage;

    otherStorage.removeItem('accessToken');
    otherStorage.removeItem('user');

    storage.setItem('accessToken', token);
    storage.setItem('user', JSON.stringify(loggedInUser));

    setAccessToken(token);
    setUser(loggedInUser);
  };

  const updateAccessToken = useCallback((token: string) => {
    const storage = localStorage.getItem('accessToken') ? localStorage : sessionStorage;

    storage.setItem('accessToken', token);

    setAccessToken(token);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Backend logout failed:', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');

      sessionStorage.removeItem('accessToken');
      sessionStorage.removeItem('user');

      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const messageSocket = useMemo(() => {
    if (!accessToken || !user || !['WORKER', 'RECRUITER'].includes(user.role)) {
      return null;
    }

    return createMessageSocket(accessToken);
  }, [accessToken, user]);

  useEffect(() => {
    if (!messageSocket) return;

    messageSocket.on('connect', () => {
      console.log('Message Socket connected:', messageSocket.id);
    });

    messageSocket.on('connection:success', (data) => {
      console.log('Message Service authenticated:', data);
    });

    messageSocket.on('connect_error', (error) => {
      console.error('Message Socket connection failed:', error.message);
    });

    messageSocket.on('disconnect', (reason) => {
      console.log('Message Socket disconnected:', reason);
    });

    messageSocket.connect();

    return () => {
      messageSocket.disconnect();
      messageSocket.removeAllListeners();
    };
  }, [messageSocket]);

  useEffect(() => {
    const handleUnauthorized = () => {
      void logout();
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);

    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [logout]);

  useEffect(() => {
    const handleTokenRefreshed = (event: Event) => {
      const customEvent = event as CustomEvent<{
        accessToken: string;
      }>;

      updateAccessToken(customEvent.detail.accessToken);
    };

    window.addEventListener('auth:token-refreshed', handleTokenRefreshed);

    return () => {
      window.removeEventListener('auth:token-refreshed', handleTokenRefreshed);
    };
  }, [updateAccessToken]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        messageSocket,
        isAuthenticated: Boolean(accessToken && user),
        login,
        updateAccessToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

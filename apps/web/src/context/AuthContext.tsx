import { createContext } from 'react';
import type { Socket } from 'socket.io-client';

export type UserRole = 'WORKER' | 'RECRUITER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  messageSocket: Socket | null;
  isAuthenticated: boolean;

  login: (accessToken: string, user: User, rememberMe: boolean) => void;

  updateAccessToken: (accessToken: string) => void;

  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

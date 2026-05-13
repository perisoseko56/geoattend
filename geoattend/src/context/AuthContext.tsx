import React, { useEffect, useState, createContext, useContext } from 'react';
import {
  api,
  setToken,
  clearAuth,
  setStoredUser,
  getStoredUser,
  getToken } from
'../lib/api';
export interface User {
  id: string;
  studentId: string;
  name: string;
  email: string;
  department?: string;
  avatar?: string;
}
interface AuthContextType {
  user: User | null;
  login: (studentId: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);
export function AuthProvider({ children }: {children: ReactNode;}) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Restore session from localStorage on initial load
  useEffect(() => {
    const token = getToken();
    const stored = getStoredUser();
    if (token && stored) {
      setUser(stored);
    }
    setIsLoading(false);
  }, []);
  const login = async (studentId: string, password: string) => {
    const data = await api.login(studentId, password);
    setToken(data.token);
    setStoredUser(data.user);
    setUser(data.user);
  };
  const logout = () => {
    clearAuth();
    setUser(null);
  };
  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isAuthenticated: !!user,
        isLoading
      }}>
      
      {children}
    </AuthContext.Provider>);

}
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { authApi } from "@/api/authApi";
import type { User, UserRole } from "@/api/types";
import { auditLogger } from "@/lib/auditLogger";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  hasRole: (role: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setIsLoading(false);
      return;
    }
    try {
      const me = await authApi.getMe();
      setUser(me);
    } catch {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const response = await authApi.login({ email, password });
    localStorage.setItem("access_token", response.access);
    localStorage.setItem("refresh_token", response.refresh);
    setUser(response.user);
    return response.user;
  };

  const logout = async () => {
    // 1. Blacklist the refresh token FIRST (while tokens still exist)
    try {
      await authApi.logout();
    } catch {
      // Ignore logout API errors
    }
    // 2. Log the event
    auditLogger.log("LOGOUT", `Déconnexion de ${user?.name || "utilisateur inconnu"}`, {
      userId: user?.id,
      userRole: user?.role,
      schoolId: localStorage.getItem("current_school_id"),
    });
    // 3. THEN clear everything
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("current_school_id");
    setUser(null);
  };

  const hasRole = (role: UserRole | UserRole[]) => {
    if (!user) return false;
    if (Array.isArray(role)) return role.includes(user.role);
    return user.role === role;
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, isAuthenticated: !!user, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}

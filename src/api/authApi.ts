import apiClient from "./client";
import type { LoginRequest, LoginResponse, User } from "./types";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

// Mock users for development
// 🔒 Mock users — chaque utilisateur (sauf superadmin) est strictement rattaché à UNE seule école
const mockUsers: (User & { password: string })[] = [
  { id: "u1", email: "directeur@ecole.fr", name: "M. Diop", role: "directeur", is_active: true, school_id: "sch1", password: "directeur123" },
  { id: "u2", email: "censeur@ecole.fr", name: "M. Ndiaye", role: "censeur", is_active: true, school_id: "sch1", password: "censeur123" },
  { id: "u3", email: "secretaire@ecole.fr", name: "Mme Sow", role: "secretaire", is_active: true, school_id: "sch1", password: "secretaire123" },
  { id: "u4", email: "comptable@ecole.fr", name: "Mme Niang", role: "comptable", is_active: true, school_id: "sch1", password: "comptable123" },
  { id: "u5", email: "leclerc@ecole.fr", name: "M. Leclerc", role: "enseignant", is_active: true, school_id: "sch1", password: "teacher123" },
  { id: "u6", email: "fatou@parent.fr", name: "Fatou Diallo", role: "parent", is_active: true, school_id: "sch1", password: "parent123" },
  { id: "u7", email: "aminata@ecole.fr", name: "Aminata Diallo", role: "eleve", is_active: true, school_id: "sch1", password: "student123" },
  { id: "u8", email: "superadmin@ecole.fr", name: "Super Admin", role: "superadmin", is_active: true, school_id: null, password: "super123" },
];

export const authApi = {
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    if (USE_MOCK) {
      const user = mockUsers.find(
        u => u.email === credentials.email && u.password === credentials.password
      );
      if (!user) {
        throw new Error("Email ou mot de passe incorrect");
      }
      const { password, ...userWithoutPassword } = user;
      const tokens = {
        access: `mock_access_${user.id}_${Date.now()}`,
        refresh: `mock_refresh_${user.id}_${Date.now()}`,
      };
      return { ...tokens, user: userWithoutPassword };
    }
    return apiClient.post<LoginResponse>("/auth/token/", credentials);
  },

  async getMe(): Promise<User> {
    if (USE_MOCK) {
      const token = localStorage.getItem("access_token");
      if (!token) throw new Error("Non authentifié");
      const userId = token.split("_")[2];
      const user = mockUsers.find(u => u.id === userId);
      if (!user) throw new Error("Utilisateur non trouvé");
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    }
    return apiClient.get<User>("/auth/me/");
  },

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem("refresh_token");
    if (!USE_MOCK && refreshToken) {
      try {
        await apiClient.post("/auth/token/blacklist/", { refresh: refreshToken });
      } catch {
        // Ignore logout errors
      }
    }
    // Token cleanup is handled by AuthContext — do NOT clear here
  },

  async register(data: { email: string; password: string; name: string; role: string }): Promise<User> {
    return apiClient.post<User>("/auth/register/", data);
  },

  async resetPassword(email: string): Promise<void> {
    if (USE_MOCK) return;
    await apiClient.post("/auth/password-reset/", { email });
  },

  async confirmResetPassword(token: string, password: string): Promise<void> {
    await apiClient.post("/auth/password-reset/confirm/", { token, password });
  },
};

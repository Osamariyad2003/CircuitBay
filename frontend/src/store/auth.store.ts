import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authApi } from "@/lib/api/services";

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  login: (email: string, password: string) => Promise<User>;
  register: (data: { email: string; password: string; fullName: string; phone?: string }) => Promise<User>;
  logout: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      loading: false,
      setUser: (user) => set({ user }),
      login: async (email, password) => {
        set({ loading: true });
        try {
          const res = await authApi.login({ email, password }) as {
            userId: string; email: string; fullName: string; role: string;
          };
          const user: User = { id: res.userId, email: res.email, fullName: res.fullName, role: res.role };
          set({ user, loading: false });
          return user;
        } catch (err) {
          set({ loading: false });
          throw err;
        }
      },
      register: async (data) => {
        set({ loading: true });
        try {
          const res = await authApi.register(data) as {
            userId: string; email: string; fullName: string; role: string;
          };
          const user: User = { id: res.userId, email: res.email, fullName: res.fullName, role: res.role };
          set({ user, loading: false });
          return user;
        } catch (err) {
          set({ loading: false });
          throw err;
        }
      },
      logout: async () => {
        try { await authApi.logout(); } catch { /* ok */ }
        set({ user: null });
      },
      fetchProfile: async () => {
        try {
          const profile = await authApi.me();
          set({ user: { id: profile.userId, email: profile.email, fullName: profile.fullName, role: profile.role } });
        } catch {
          set({ user: null });
        }
      },
      isAuthenticated: () => get().user !== null,
    }),
    {
      name: "circuitbay-auth",
      partialize: (state) => ({
        user: state.user
          ? { id: state.user.id, email: state.user.email, fullName: state.user.fullName }
          : null,
      }),
    },
  ),
);

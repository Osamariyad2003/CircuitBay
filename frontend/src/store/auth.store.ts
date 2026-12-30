import { create } from "zustand";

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
  isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  loading: false,
  setUser: (user) => set({ user }),
  isAuthenticated: () => get().user !== null,
}));

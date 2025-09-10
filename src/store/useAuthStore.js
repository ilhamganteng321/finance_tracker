import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      loading: true,
      
      setUser: (userData) => set({ 
        user: userData, 
        isAuthenticated: !!userData,
        loading: false 
      }),
      
      clearUser: () => set({ 
        user: null, 
        isAuthenticated: false,
        loading: false 
      }),
      
      updateUserProfile: (updates) => set(state => ({
        user: { ...state.user, ...updates }
      }))
    }),
    {
      name: 'auth-storage', // Nama untuk localStorage
    }
  )
);
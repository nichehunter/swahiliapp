"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

const initialState = {
  user: null,

  isAuthenticated: false,
};

export const useAuthStore = create(
  persist(
    (set) => ({
      ...initialState,

      hasHydrated: false,

      setHasHydrated: (hasHydrated) =>
        set({
          hasHydrated,
        }),

      setAuth: ({ user = null }) =>
        set({
          user,
          isAuthenticated: true,
        }),

      setUser: (user) =>
        set({
          user,
        }),

      logout: () =>
        set({
          ...initialState,
        }),
    }),

    {
      name: "swahiliexpi-auth-storage",

      partialize: (state) => ({
        user: state.user,

        isAuthenticated: state.isAuthenticated,
      }),

      onRehydrateStorage: () => {
        return (state, error) => {
          if (!error) {
            state?.setHasHydrated(true);
          }
        };
      },
    },
  ),
);

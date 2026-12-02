/* Estado de sessão da interface (perfil activo e preferências de UI).
   Apenas o identificador da conta de demonstração é mantido em sessionStorage,
   para não interromper a navegação; nenhum dado empresarial é persistido. */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface SessionState {
  userId: string | null;
  remember: boolean;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  commandOpen: boolean;
  assistantOpen: boolean;
  tourOpen: boolean;
  notificationsOpen: boolean;
  searchHistory: string[];
  login: (userId: string, remember?: boolean) => void;
  logout: () => void;
  switchUser: (userId: string) => void;
  setSidebarCollapsed: (v: boolean) => void;
  setMobileNavOpen: (v: boolean) => void;
  setCommandOpen: (v: boolean) => void;
  setAssistantOpen: (v: boolean) => void;
  setTourOpen: (v: boolean) => void;
  setNotificationsOpen: (v: boolean) => void;
  pushSearch: (q: string) => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      userId: null,
      remember: false,
      sidebarCollapsed: false,
      mobileNavOpen: false,
      commandOpen: false,
      assistantOpen: false,
      tourOpen: false,
      notificationsOpen: false,
      searchHistory: [],
      login: (userId, remember = false) => set({ userId, remember }),
      logout: () => set({ userId: null, searchHistory: [], assistantOpen: false, tourOpen: false }),
      switchUser: (userId) => set({ userId, mobileNavOpen: false }),
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      setMobileNavOpen: (v) => set({ mobileNavOpen: v }),
      setCommandOpen: (v) => set({ commandOpen: v }),
      setAssistantOpen: (v) => set({ assistantOpen: v }),
      setTourOpen: (v) => set({ tourOpen: v }),
      setNotificationsOpen: (v) => set({ notificationsOpen: v }),
      pushSearch: (q) => set((s) => ({ searchHistory: [q, ...s.searchHistory.filter((x) => x !== q)].slice(0, 8) })),
    }),
    {
      name: "alfa5-sigd-sessao",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ userId: s.userId, remember: s.remember, sidebarCollapsed: s.sidebarCollapsed }),
    },
  ),
);

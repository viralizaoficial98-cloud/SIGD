/* Estado de interface das mensagens (painel lateral rápido). Sem dados empresariais. */
import { create } from "zustand";

interface ChatUiState {
  panelOpen: boolean;
  conversationId: string | null;
  openPanel: (conversationId?: string | null) => void;
  closePanel: () => void;
  select: (conversationId: string | null) => void;
}

export const useChatUi = create<ChatUiState>()((set) => ({
  panelOpen: false,
  conversationId: null,
  openPanel: (conversationId = null) => set((s) => ({ panelOpen: true, conversationId: conversationId ?? s.conversationId })),
  closePanel: () => set({ panelOpen: false }),
  select: (conversationId) => set({ conversationId }),
}));

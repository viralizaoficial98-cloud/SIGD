"use client";
import { useMemo } from "react";
import { useAccess } from "@/hooks/use-access";
import { useData } from "@/stores/data-store";
import type { ChatMessage, Conversation } from "@/types";

export interface ConversationSummary {
  conversation: Conversation;
  otherId: string;
  last: ChatMessage | undefined;
  unread: number;
}

/** Conversas do utilizador activo, ordenadas pela actividade mais recente. */
export function useMyConversations(): ConversationSummary[] {
  const ctx = useAccess();
  const conversations = useData((s) => s.conversations);
  const messages = useData((s) => s.messages);
  return useMemo(() => {
    const me = ctx?.employee.id;
    if (!me) return [];
    return conversations
      .filter((c) => c.participantIds.includes(me))
      .map((c) => {
        const msgs = messages.filter((m) => m.conversationId === c.id);
        return { conversation: c, otherId: c.participantIds.find((p) => p !== me) ?? me, last: msgs[msgs.length - 1], unread: msgs.filter((m) => !m.readBy[me]).length };
      })
      .sort((a, b) => (b.last?.sentAt ?? b.conversation.updatedAt).localeCompare(a.last?.sentAt ?? a.conversation.updatedAt));
  }, [ctx, conversations, messages]);
}

export function useUnreadMessages(): number {
  const list = useMyConversations();
  return list.reduce((a, c) => a + c.unread, 0);
}

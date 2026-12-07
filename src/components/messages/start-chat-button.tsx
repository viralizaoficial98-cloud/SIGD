"use client";
import * as React from "react";
import { MessageSquareText } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useAccess } from "@/hooks/use-access";
import { can } from "@/lib/permissions";
import { services } from "@/services";
import { useChatUi } from "@/stores/chat-store";

/** Abre (ou retoma) a conversa com um funcionário no painel lateral, sem sair da página actual. */
export function openChatWith(employeeId: string, context: { documentId?: string | null; processId?: string | null } = {}) {
  try {
    const conv = services.messages.openConversation(employeeId, context);
    useChatUi.getState().openPanel(conv.id);
    return conv;
  } catch (e) {
    toast.error("Não foi possível abrir a conversa", { description: (e as Error).message });
    return null;
  }
}

export function StartChatButton({ employeeId, documentId = null, processId = null, label = "Conversar", variant = "outline", size, className }: { employeeId: string; documentId?: string | null; processId?: string | null; label?: string; variant?: ButtonProps["variant"]; size?: ButtonProps["size"]; className?: string }) {
  const ctx = useAccess();
  if (!ctx || !can(ctx, "mensagens.comunicar") || employeeId === ctx.employee.id) return null;
  return (
    <Button variant={variant} size={size} className={className} data-testid="conversar-responsavel" onClick={() => openChatWith(employeeId, { documentId, processId })}>
      <MessageSquareText /> {label}
    </Button>
  );
}

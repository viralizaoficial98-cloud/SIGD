"use client";
import * as React from "react";
import { usePathname } from "next/navigation";
import { MessageSquareText } from "lucide-react";
import { Dialog, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { useChatUi } from "@/stores/chat-store";
import { useSession } from "@/stores/session-store";
import { ChatWorkspace } from "./chat-workspace";

/** Painel lateral rápido de mensagens, disponível em todas as páginas. */
export function ChatPanel() {
  const open = useChatUi((s) => s.panelOpen);
  const close = useChatUi((s) => s.closePanel);
  const pathname = usePathname();
  const userId = useSession((s) => s.userId);
  React.useEffect(() => { close(); }, [pathname, close]);
  // A conversa seleccionada pertence ao utilizador anterior: limpar ao alternar de utilizador.
  React.useEffect(() => { useChatUi.getState().select(null); }, [userId]);
  return (
    <Dialog open={open} onOpenChange={(v) => !v && close()}>
      <SheetContent width="max-w-md" aria-describedby={undefined} data-testid="painel-mensagens">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3 pr-12">
          <MessageSquareText className="size-4 text-primary" />
          <DialogTitle className="text-[15px] font-semibold">Mensagens</DialogTitle>
        </div>
        <ChatWorkspace mode="panel" />
      </SheetContent>
    </Dialog>
  );
}

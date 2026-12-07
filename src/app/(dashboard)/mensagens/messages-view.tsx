"use client";
import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/common/page-header";
import { ChatWorkspace } from "@/components/messages/chat-workspace";
import { openChatWith } from "@/components/messages/start-chat-button";
import { useChatUi } from "@/stores/chat-store";
import { useData } from "@/stores/data-store";

export function MessagesView() {
  const sp = useSearchParams();
  const router = useRouter();
  const select = useChatUi((s) => s.select);
  const conversations = useData((s) => s.conversations);
  const handled = React.useRef<string | null>(null);

  React.useEffect(() => {
    const key = sp.toString();
    if (handled.current === key) return;
    handled.current = key;
    const c = sp.get("c");
    const com = sp.get("com");
    if (c && conversations.some((x) => x.id === c)) select(c);
    else if (com) {
      const conv = openChatWith(com, { documentId: sp.get("documento"), processId: sp.get("processo") });
      useChatUi.getState().closePanel();
      if (conv) { select(conv.id); router.replace(`/mensagens?c=${conv.id}`, { scroll: false }); }
    }
  }, [sp, conversations, select, router]);

  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Comunicação" title="Mensagens" description="Conversas internas, com ligação aos documentos e processos. As mensagens e chamadas não substituem decisões formais." />
      <ChatWorkspace mode="page" />
    </div>
  );
}

"use client";
import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { BRAND } from "@/config/brand";
import { useAccess } from "@/hooks/use-access";
import { useMounted } from "@/hooks/use-mounted";
import { canAccessRoute } from "@/lib/permissions";
import { mutate } from "@/stores/data-store";
import { useSession } from "@/stores/session-store";
import { pushAudit } from "@/services/mock/effects";
import { AccessDenied } from "./access-denied";
import { CommandPalette } from "./command-palette";
import { LoadingScreen } from "./loading-screen";
import { MobileNav } from "./mobile-nav";
import { NotificationPanel } from "./notification-panel";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { ChatPanel } from "@/components/messages/chat-panel";
import { CallOverlay } from "@/components/messages/call-overlay";

export function AppShell({ children }: { children: React.ReactNode }) {
  const mounted = useMounted();
  const userId = useSession((s) => s.userId);
  const router = useRouter();
  const pathname = usePathname();
  const ctx = useAccess();
  const allowed = canAccessRoute(ctx, pathname);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    // Aguarda a reidratação do sessionStorage antes de decidir redireccionar.
    const unsub = useSession.persist.onFinishHydration(() => setHydrated(true));
    if (useSession.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);
  React.useEffect(() => {
    if (hydrated && !userId) router.replace("/login");
  }, [hydrated, userId, router]);
  React.useEffect(() => {
    if (ctx && !allowed) mutate((d) => pushAudit(d, "acesso_negado", "sessao", null, `Rota ${pathname}`, "negado", "Tentativa de acesso a rota não autorizada (simulação)."));
  }, [ctx, allowed, pathname]);

  if (!mounted || !hydrated || !userId || !ctx) return <LoadingScreen />;

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-white">Saltar para o conteúdo</a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="conteudo" className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin">
          <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: "easeOut" }} className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
            {allowed ? children : <AccessDenied />}
          </motion.div>
          <footer className="mx-auto flex max-w-[1500px] flex-col items-center justify-between gap-2 px-4 pb-6 pt-2 text-[11px] text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
            <span>{BRAND.company} · {BRAND.platformShort}</span>
            <span>{BRAND.slogan}</span>
          </footer>
        </main>
      </div>
      <MobileNav />
      <CommandPalette />
      <NotificationPanel />
      <ChatPanel />
      <CallOverlay />
    </div>
  );
}

"use client";
import { BRAND } from "@/config/brand";
import { Alfa5Logo } from "@/components/common/brand";
import { Dialog, SheetContent } from "@/components/ui/dialog";
import { useSession } from "@/stores/session-store";
import { SidebarContent } from "./sidebar";

export function MobileNav() {
  const open = useSession((s) => s.mobileNavOpen);
  const setOpen = useSession((s) => s.setMobileNavOpen);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <SheetContent side="left" width="max-w-[290px]" className="border-sidebar-border bg-sidebar text-sidebar-foreground [&>button]:text-sidebar-muted" aria-describedby={undefined}>
        <div className="flex h-16 items-center px-4">
          <Alfa5Logo height={40} surface="dark" className="!p-1" />
          <span className="ml-3 min-w-0"><span className="block text-[14px] font-semibold text-white">{BRAND.companyShort}</span><span className="block text-[11px] text-sidebar-muted">{BRAND.platformShort}</span></span>
        </div>
        <SidebarContent collapsed={false} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Dialog>
  );
}

"use client";
import { BRAND } from "@/config/brand";
import { BrandLogo } from "@/components/common/brand";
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
          <BrandLogo height={28} onDark />
          <span className="sr-only">{BRAND.platform}</span>
        </div>
        <SidebarContent collapsed={false} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Dialog>
  );
}

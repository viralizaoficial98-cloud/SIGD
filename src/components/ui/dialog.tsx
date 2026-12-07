"use client";
import * as React from "react";
import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;
export const DialogTitle = D.Title;

export function DialogContent({ className, children, size = "md", hideClose, ...props }: React.ComponentProps<typeof D.Content> & { size?: "sm" | "md" | "lg" | "xl" | "full"; hideClose?: boolean }) {
  const sizes = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl", full: "max-w-6xl" };
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-brand-900/40 backdrop-blur-[2px] data-[state=open]:animate-[fadeIn_150ms_ease-out]" />
      <D.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 flex max-h-[92dvh] w-[calc(100vw-1.5rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-pop data-[state=open]:animate-[dialogIn_180ms_cubic-bezier(0.16,1,0.3,1)] focus:outline-none",
          sizes[size],
          className,
        )}
        {...props}
      >
        {children}
        {!hideClose && (
          <D.Close className="absolute right-3 top-3 rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Fechar">
            <X className="size-4" />
          </D.Close>
        )}
      </D.Content>
    </D.Portal>
  );
}

export function DialogHeader({ title, description, icon, className }: { title: React.ReactNode; description?: React.ReactNode; icon?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start gap-3 border-b border-border px-6 py-4 pr-12", className)}>
      {icon && <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-primary [&_svg]:size-[18px]">{icon}</div>}
      <div className="min-w-0">
        <D.Title className="text-base font-semibold tracking-tight">{title}</D.Title>
        {description ? <D.Description className="mt-0.5 text-sm text-muted-foreground">{description}</D.Description> : <D.Description className="sr-only">{String(title)}</D.Description>}
      </div>
    </div>
  );
}

export function DialogBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto px-6 py-5 scrollbar-thin", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col-reverse gap-2 border-t border-border bg-muted/40 px-6 py-3.5 sm:flex-row sm:justify-end", className)} {...props} />;
}

/* Drawer lateral */
export function SheetContent({ className, children, side = "right", width = "max-w-xl", ...props }: React.ComponentProps<typeof D.Content> & { side?: "right" | "left"; width?: string }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-brand-900/30 backdrop-blur-[1px] data-[state=open]:animate-[fadeIn_150ms_ease-out]" />
      <D.Content
        className={cn(
          "fixed inset-y-0 z-50 flex w-full flex-col border-border bg-card shadow-pop focus:outline-none",
          side === "right" ? "right-0 border-l data-[state=open]:animate-[sheetInRight_260ms_cubic-bezier(0.16,1,0.3,1)]" : "left-0 border-r data-[state=open]:animate-[sheetInLeft_260ms_cubic-bezier(0.16,1,0.3,1)]",
          width,
          className,
        )}
        {...props}
      >
        {children}
        <D.Close className="absolute right-3 top-3 rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Fechar">
          <X className="size-4" />
        </D.Close>
      </D.Content>
    </D.Portal>
  );
}

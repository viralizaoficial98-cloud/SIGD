"use client";
import * as React from "react";
import { DropdownMenu as M, Tooltip as T, Popover as P, Tabs as TB, Switch as SW, Checkbox as CB } from "radix-ui";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/* Dropdown */
export const DropdownMenu = M.Root;
export const DropdownMenuTrigger = M.Trigger;
export const DropdownMenuGroup = M.Group;
export function DropdownMenuContent({ className, align = "end", sideOffset = 6, ...props }: React.ComponentProps<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content align={align} sideOffset={sideOffset} className={cn("z-50 min-w-[200px] overflow-hidden rounded-xl border border-border bg-popover p-1 text-sm shadow-pop data-[state=open]:animate-[popIn_140ms_ease-out]", className)} {...props} />
    </M.Portal>
  );
}
export function DropdownMenuItem({ className, destructive, ...props }: React.ComponentProps<typeof M.Item> & { destructive?: boolean }) {
  return <M.Item className={cn("flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-1.5 outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-45 data-[highlighted]:bg-muted [&_svg]:size-4 [&_svg]:text-muted-foreground", destructive && "text-danger data-[highlighted]:bg-danger-soft [&_svg]:text-danger", className)} {...props} />;
}
export function DropdownMenuLabel({ className, ...props }: React.ComponentProps<typeof M.Label>) {
  return <M.Label className={cn("px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground", className)} {...props} />;
}
export function DropdownMenuSeparator() {
  return <M.Separator className="-mx-1 my-1 h-px bg-border" />;
}

/* Tooltip */
export const TooltipProvider = T.Provider;
export function Tooltip({ content, children, side = "top" }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "right" | "bottom" | "left" }) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content side={side} sideOffset={6} className="z-[60] max-w-xs rounded-md bg-brand-900 px-2 py-1 text-xs text-white shadow-pop data-[state=delayed-open]:animate-[popIn_120ms_ease-out] dark:bg-[#24382d]">
          {content}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}

/* Popover */
export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export const PopoverClose = P.Close;
export function PopoverContent({ className, align = "end", sideOffset = 8, ...props }: React.ComponentProps<typeof P.Content>) {
  return (
    <P.Portal>
      <P.Content align={align} sideOffset={sideOffset} className={cn("z-50 rounded-xl border border-border bg-popover shadow-pop outline-none data-[state=open]:animate-[popIn_140ms_ease-out]", className)} {...props} />
    </P.Portal>
  );
}

/* Tabs */
export const Tabs = TB.Root;
export const TabsContent = TB.Content;
export function TabsList({ className, ...props }: React.ComponentProps<typeof TB.List>) {
  return <TB.List className={cn("inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted p-1 scrollbar-none", className)} {...props} />;
}
export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TB.Trigger>) {
  return <TB.Trigger className={cn("inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium text-muted-foreground transition-all hover:text-foreground data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm [&_svg]:size-3.5", className)} {...props} />;
}
/* Abas sublinhadas (detalhes) */
export function UnderlineTabsList({ className, ...props }: React.ComponentProps<typeof TB.List>) {
  return <TB.List className={cn("flex items-center gap-5 overflow-x-auto border-b border-border scrollbar-none", className)} {...props} />;
}
export function UnderlineTabsTrigger({ className, ...props }: React.ComponentProps<typeof TB.Trigger>) {
  return <TB.Trigger className={cn("relative -mb-px inline-flex shrink-0 items-center gap-1.5 border-b-2 border-transparent pb-2.5 pt-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground [&_svg]:size-3.5", className)} {...props} />;
}

/* Switch e Checkbox */
export function Switch({ className, ...props }: React.ComponentProps<typeof SW.Root>) {
  return (
    <SW.Root className={cn("relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-input transition-colors data-[state=checked]:bg-primary disabled:opacity-50", className)} {...props}>
      <SW.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[18px]" />
    </SW.Root>
  );
}
export function Checkbox({ className, ...props }: React.ComponentProps<typeof CB.Root>) {
  return (
    <CB.Root className={cn("grid size-4 shrink-0 place-items-center rounded border border-input bg-card transition-colors data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-white", className)} {...props}>
      <CB.Indicator><Check className="size-3" strokeWidth={3} /></CB.Indicator>
    </CB.Root>
  );
}

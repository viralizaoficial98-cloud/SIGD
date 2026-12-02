import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { FadeIn } from "./motion";

export function PageHeader({ title, description, actions, eyebrow, className, children }: { title: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; eyebrow?: React.ReactNode; className?: string; children?: React.ReactNode }) {
  return (
    <FadeIn className={cn("mb-6", className)}>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          {eyebrow && <div className="mb-1.5 text-xs font-medium uppercase tracking-[0.12em] text-primary">{eyebrow}</div>}
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground sm:text-2xl">{title}</h1>
          {description && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </FadeIn>
  );
}

"use client";
import * as React from "react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { MotionConfig } from "motion/react";
import { BrandProvider } from "@/components/common/brand";
import { TooltipProvider } from "@/components/ui/menu";

export function Providers({ children, brand }: { children: React.ReactNode; brand: { logoSrc: string | null; symbolSrc: string | null } }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <BrandProvider value={brand}>
        <MotionConfig reducedMotion="user">
          <TooltipProvider delayDuration={250}>
            {children}
            <Toaster position="bottom-right" richColors closeButton toastOptions={{ className: "!rounded-xl !text-sm" }} />
          </TooltipProvider>
        </MotionConfig>
      </BrandProvider>
    </ThemeProvider>
  );
}

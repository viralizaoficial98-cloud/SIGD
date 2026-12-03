import type { Metadata, Viewport } from "next";
import fs from "node:fs";
import path from "node:path";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { BRAND } from "@/config/brand";
import { Providers } from "@/components/layout/providers";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: `${BRAND.platform} — ${BRAND.company}`, template: `%s · ${BRAND.platform}` },
  description: `${BRAND.fullName}. ${BRAND.slogan}`,
  applicationName: BRAND.platform,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false, noimageindex: true } },
  openGraph: { title: BRAND.platform, description: BRAND.slogan, siteName: BRAND.platform, images: [{ url: "/branding/alfa5-logo.jpg", width: 299, height: 251, alt: BRAND.company }] },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#103B2B" }, { media: "(prefers-color-scheme: dark)", color: "#0B2016" }],
};

/** Detecta o logótipo oficial colocado em public/branding (no momento da compilação/renderização). */
function detect(candidates: readonly string[]): string | null {
  try {
    const dir = path.join(process.cwd(), "public", "branding");
    const found = candidates.find((f) => fs.existsSync(path.join(dir, f)));
    return found ? `/branding/${found}` : null;
  } catch {
    return null;
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const brand = { logoSrc: detect(BRAND.logoCandidates), symbolSrc: detect(BRAND.symbolCandidates) };
  return (
    <html lang="pt-AO" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        <Providers brand={brand}>{children}</Providers>
      </body>
    </html>
  );
}

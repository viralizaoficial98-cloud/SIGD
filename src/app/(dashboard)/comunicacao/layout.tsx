import type { Metadata } from "next";

export const metadata: Metadata = { title: "Comunicação Interna" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

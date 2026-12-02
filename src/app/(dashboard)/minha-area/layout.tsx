import type { Metadata } from "next";

export const metadata: Metadata = { title: "Minha Área de Trabalho" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

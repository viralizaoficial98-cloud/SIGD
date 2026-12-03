import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Configurações", template: "%s · ALFA 5 Gestão Documental" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

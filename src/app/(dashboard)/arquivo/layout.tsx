import type { Metadata } from "next";

export const metadata: Metadata = { title: "Arquivo Digital" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

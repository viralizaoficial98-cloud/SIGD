import { Suspense } from "react";
import type { Metadata } from "next";
import { StructureManager } from "./structure-manager";

export const metadata: Metadata = { title: "Estrutura organizacional" };

export default function Page() {
  return <Suspense><StructureManager /></Suspense>;
}

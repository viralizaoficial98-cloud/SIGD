import { Suspense } from "react";
import type { Metadata } from "next";
import { AuditView } from "./audit-view";

export const metadata: Metadata = { title: "Auditoria" };

export default function Page() {
  return <Suspense><AuditView /></Suspense>;
}

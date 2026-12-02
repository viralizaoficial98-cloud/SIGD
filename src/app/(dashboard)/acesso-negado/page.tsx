import type { Metadata } from "next";
import { AccessDenied } from "@/components/layout/access-denied";

export const metadata: Metadata = { title: "Acesso não autorizado" };

export default function Page() {
  return <AccessDenied />;
}

import { Suspense } from "react";
import { DocumentsList } from "./documents-list";

export const metadata = { title: "Documentos" };

export default function DocumentosPage() {
  return <Suspense><DocumentsList /></Suspense>;
}

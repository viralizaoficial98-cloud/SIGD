import { Suspense } from "react";
import { NewDocumentForm } from "./new-document-form";

export const metadata = { title: "Novo Documento" };

export default function NovoDocumentoPage() {
  return <Suspense><NewDocumentForm /></Suspense>;
}

import { Suspense } from "react";
import { NewDocumentWizard } from "./new-document-wizard";

export const metadata = { title: "Novo documento" };

export default function NovoDocumentoPage() {
  return <Suspense><NewDocumentWizard /></Suspense>;
}

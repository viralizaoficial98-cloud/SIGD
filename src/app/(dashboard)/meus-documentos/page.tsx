import { Suspense } from "react";
import { DocumentsList } from "../documentos/documents-list";

export const metadata = { title: "Meus Documentos" };

export default function MeusDocumentosPage() {
  return <Suspense><DocumentsList mode="meus" /></Suspense>;
}

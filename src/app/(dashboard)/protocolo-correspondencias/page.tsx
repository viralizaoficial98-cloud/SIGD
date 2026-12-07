import { Suspense } from "react";
import { RegistryBook } from "./registry-book";

export const metadata = { title: "Protocolo e Correspondências" };

export default function Page() {
  return <Suspense><RegistryBook /></Suspense>;
}

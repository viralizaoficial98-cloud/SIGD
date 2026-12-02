import { Suspense } from "react";
import { ProtocolBook } from "./protocol-book";

export const metadata = { title: "Protocolo electrónico" };

export default function ProtocoloPage() {
  return <Suspense><ProtocolBook /></Suspense>;
}

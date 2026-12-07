import { Suspense } from "react";
import { MessagesView } from "./messages-view";

export const metadata = { title: "Mensagens" };

export default function Page() {
  return <Suspense><MessagesView /></Suspense>;
}

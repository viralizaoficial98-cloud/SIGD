import { Suspense } from "react";
import { InboxView } from "./inbox-view";

export const metadata = { title: "Caixa de entrada" };

export default function Page() {
  return <Suspense><InboxView /></Suspense>;
}

import { Suspense } from "react";
import { ContractsView } from "./contracts-view";

export const metadata = { title: "Contratos" };

export default function Page() {
  return <Suspense><ContractsView /></Suspense>;
}

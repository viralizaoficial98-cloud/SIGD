import { Suspense } from "react";
import { ProcessList } from "./process-list";

export const metadata = { title: "Processos" };

export default function Page() {
  return <Suspense><ProcessList /></Suspense>;
}

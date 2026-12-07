import { Suspense } from "react";
import { RegisterWizard } from "./register-wizard";

export const metadata = { title: "Novo Registo" };

export default function Page() {
  return <Suspense><RegisterWizard /></Suspense>;
}

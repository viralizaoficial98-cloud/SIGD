import { Suspense } from "react";
import type { Metadata } from "next";
import { EmployeesView } from "./employees-view";

export const metadata: Metadata = { title: "Funcionários" };

export default function Page() {
  return <Suspense><EmployeesView /></Suspense>;
}

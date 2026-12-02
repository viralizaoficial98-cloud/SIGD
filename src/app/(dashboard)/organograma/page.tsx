import { Suspense } from "react";
import type { Metadata } from "next";
import { OrgChart } from "./org-chart";

export const metadata: Metadata = { title: "Organograma" };

export default function Page() {
  return <Suspense><OrgChart /></Suspense>;
}

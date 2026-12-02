import { Suspense } from "react";
import { WorkflowStudio } from "@/components/workflow/workflow-editor";

export const metadata = { title: "Fluxos de trabalho" };

export default function Page() {
  return <Suspense><WorkflowStudio /></Suspense>;
}

import { Suspense } from "react";
import { MeetingsView } from "./meetings-view";

export const metadata = { title: "Reuniões" };

export default function Page() {
  return <Suspense><MeetingsView /></Suspense>;
}

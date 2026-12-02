"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/stores/session-store";
import { LoadingScreen } from "@/components/layout/loading-screen";

export default function Home() {
  const router = useRouter();
  useEffect(() => {
    const id = setTimeout(() => router.replace(useSession.getState().userId ? "/dashboard" : "/login"), 50);
    return () => clearTimeout(id);
  }, [router]);
  return <LoadingScreen />;
}

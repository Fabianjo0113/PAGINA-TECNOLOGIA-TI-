"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader } from "@/components/loader";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    // This is the root page, its only job is to redirect to the dashboard.
    // The AppShell wrapping the dashboard will handle auth checks.
    router.replace('/dashboard');
  }, [router]);

  return <Loader />;
}

"use client";

import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader } from "@/components/loader";
import "@/styles/loading.css";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Simulate a delay for the splash screen
    const timer = setTimeout(() => {
      if (!loading) {
        if (user) {
          router.replace('/dashboard');
        } else {
          router.replace('/login');
        }
      }
    }, 2000); // 2-second delay

    return () => clearTimeout(timer);
  }, [user, loading, router]);

  return <Loader />;
}


"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// This page just redirects to the first sub-region tab
export default function BolivarRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/inventario/bolivar/norte');
  }, [router]);

  return null; // Or a loading spinner
}

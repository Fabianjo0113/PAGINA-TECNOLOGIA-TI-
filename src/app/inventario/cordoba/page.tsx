
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// This page just redirects to the first sub-region tab
export default function CordobaRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/inventario/cordoba/bajo-sinu');
  }, [router]);

  return null; // Or a loading spinner
}

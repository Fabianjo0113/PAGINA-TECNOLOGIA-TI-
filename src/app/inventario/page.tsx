
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function InventoryRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/inventario/general');
  }, [router]);

  return null; // Or a loading spinner
}

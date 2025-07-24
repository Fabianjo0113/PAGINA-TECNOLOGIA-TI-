
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function BolivarRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/inventario/bolivar/norte');
  }, [router]);

  return (
    <div className="flex items-center justify-center p-8">
      <p>Redirigiendo a Bolívar Norte...</p>
    </div>
  );
}


"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CordobaRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/inventario/cordoba/bajo-sinu');
  }, [router]);

  return (
    <div className="flex items-center justify-center p-8">
      <p>Redirigiendo a Córdoba Bajo Sinú...</p>
    </div>
  );
}

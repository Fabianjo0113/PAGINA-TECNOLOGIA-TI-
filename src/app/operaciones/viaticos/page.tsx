"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';

export default function ViaticosRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/financiera/viaticos/dashboard');
  }, [router]);

  return (
    <AppShell>
        <div className="flex h-full min-h-[50vh] items-center justify-center">
        <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Redirigiendo al dashboard de viáticos...
        </div>
        </div>
    </AppShell>
  );
}

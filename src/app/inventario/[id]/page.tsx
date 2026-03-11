
"use client";

import { useEffect, useState } from 'react';
import { useParams, notFound, useRouter } from 'next/navigation';
import { findInventarioById } from '@/lib/actions/inventory';
import type { InventarioEquipoData } from '@/lib/schema';
import { ViewModeDisplay } from '@/components/view-mode-display';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';

export default function PublicInventarioPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const [item, setItem] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // If the ID is 'cronograma', redirect to the correct page with a query param.
    if (id === 'cronograma') {
        router.replace('/inventario?view=schedule');
        return; // Stop further execution
    }

    async function fetchItem() {
      if (!id) return;
      try {
        const data = await findInventarioById(id);
        if (!data) {
          notFound();
        } else {
          setItem(data);
        }
      } catch (error) {
        console.error("Failed to fetch inventory item:", error);
        notFound();
      } finally {
        setLoading(false);
      }
    }
    fetchItem();
  }, [id, router]);

  if (loading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin"/></div>;
  }

  // If we redirected, item will be null, and we'll render nothing before the redirect happens.
  if (!item) {
    return null;
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
        <PageHeader 
            title={`Detalles del Equipo: ${item.nombreEquipo}`}
            description="Información pública del activo escaneado."
        >
            <Button asChild variant="outline">
                <Link href="/inventario">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver al Inventario
                </Link>
            </Button>
        </PageHeader>
        <Card>
            <CardContent className="pt-6">
                <ViewModeDisplay item={item} onSuccess={() => {
                  async function refetch() {
                    const data = await findInventarioById(id);
                     if (data) {
                       setItem(data);
                     }
                  }
                  refetch();
                }} />
            </CardContent>
        </Card>
    </div>
  );
}


"use client";

import { useEffect, useState } from 'react';
import { useParams, notFound } from 'next/navigation';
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
  const [item, setItem] = useState<(InventarioEquipoData & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
  }, [id]);

  if (loading) {
    return <div className="flex h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin"/></div>;
  }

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
                <ViewModeDisplay item={item} onSuccess={fetchItem} />
            </CardContent>
        </Card>
    </div>
  );
}

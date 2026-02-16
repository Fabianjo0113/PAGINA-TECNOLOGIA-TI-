"use client";

import { useState } from 'react';
import { ProductForm } from '@/components/product-form';
import type { ProductData } from '@/lib/schema';
import { saveProduct } from '@/lib/actions/elab-products';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

function NewProductPageComponent() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: ProductData) => {
    setIsLoading(true);
    const result = await saveProduct(data); 
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Producto Creado",
        description: `El producto "${data.name}" ha sido creado exitosamente en el catálogo de e-lab.`,
      });
      router.push('/admin/elab/products');
    } else {
      toast({
        title: "Error al Crear",
        description: result.error || "No se pudo crear el producto.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
       <PageHeader
          title="Crear Nuevo Producto"
          description="Añade un nuevo artículo al catálogo de e-lab."
        />
      <ProductForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}

export default function NewProductPage() {
    return (
        <AppShell>
            <NewProductPageComponent />
        </AppShell>
    );
}

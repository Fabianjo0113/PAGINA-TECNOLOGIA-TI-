"use client";

import { useState, useEffect } from 'react';
import { ProductForm } from '@/components/product-form';
import type { ProductData } from '@/lib/schema';
import { getProduct, updateProduct } from '@/lib/actions/elab-products';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useParams, notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';

function EditProductPageComponent() {
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;
  
  const [isLoading, setIsLoading] = useState(false);
  const [initialData, setInitialData] = useState<ProductData | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    async function fetchProduct() {
      if (!id) return;
      const product = await getProduct(id);
      if (!product) {
        notFound();
      } else {
        setInitialData(product);
      }
      setLoadingData(false);
    }
    fetchProduct();
  }, [id]);

  const handleSubmit = async (data: ProductData) => {
    setIsLoading(true);
    const result = await updateProduct(id, data);
    setIsLoading(false);

    if (result.success) {
      toast({
        title: "Producto Actualizado",
        description: `El producto "${data.name}" ha sido actualizado.`,
      });
      router.push('/admin/elab/products');
    } else {
      toast({
        title: "Error al Actualizar",
        description: result.error || "No se pudo actualizar el producto.",
        variant: "destructive",
      });
    }
  };

  if (loadingData || !initialData) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Editar Producto</h1>
        <p className="text-muted-foreground">Modifica los detalles del producto seleccionado.</p>
      </header>
      <ProductForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        initialData={initialData}
        isEditing={true}
      />
    </div>
  );
}

export default function EditProductPage() {
    return (
        <AppShell>
            <EditProductPageComponent />
        </AppShell>
    );
}

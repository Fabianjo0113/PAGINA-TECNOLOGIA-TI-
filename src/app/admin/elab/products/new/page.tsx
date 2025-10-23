
"use client";

import { useState } from 'react';
import { ProductForm } from '@/components/product-form';
import type { ProductData } from '@/lib/schema';
import { saveProduct } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewProductPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: ProductData) => {
    setIsLoading(true);
    // La acción saveProduct ahora guarda en 'inventarioProductos'
    const result = await saveProduct(data as any); 
    setIsLoading(false);

    if (result.id) {
      toast({
        title: "Producto Creado",
        description: `El producto "${data.name}" ha sido creado exitosamente en el inventario central.`,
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
       <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Crear Nuevo Producto</h1>
          <p className="text-muted-foreground">Añade un nuevo artículo al catálogo de e-lab y al inventario general.</p>
        </header>
      <ProductForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}

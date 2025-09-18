"use client";

import { useState } from 'react';
import { ProductForm } from '@/components/product-form';
import type { ProductData } from '@/lib/schema';
import { saveProduct } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NewProductPage() {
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
        description: `El producto "${data.name}" ha sido creado exitosamente.`,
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
    <div>
      <Button variant="outline" asChild className="mb-6">
        <Link href="/admin/elab/products">
          <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
        </Link>
      </Button>
      <ProductForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}

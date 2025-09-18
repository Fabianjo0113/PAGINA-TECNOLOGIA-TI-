"use client";

import { useState, useEffect } from 'react';
import { ProductForm } from '@/components/product-form';
import type { ProductData } from '@/lib/schema';
import { getProduct, updateProduct } from '@/lib/actions';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useParams, notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';

export default function EditProductPage() {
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
    <div>
       <Button variant="outline" asChild className="mb-6">
        <Link href="/admin/elab/products">
          <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
        </Link>
      </Button>
      <ProductForm 
        onSubmit={handleSubmit} 
        isLoading={isLoading} 
        initialData={initialData}
        isEditing={true}
      />
    </div>
  );
}

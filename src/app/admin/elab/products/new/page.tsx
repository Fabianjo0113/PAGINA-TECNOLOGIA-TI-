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
    <div className="space-y-6">
        <Button asChild variant="outline" className="mb-4">
            <Link href="/admin/elab/products">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al listado de productos
            </Link>
        </Button>
       <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/8nWRnZKQ/image.png')" }}
        data-ai-hint="online store"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
               Crear Nuevo Producto
            </h1>
        </div>
      </header>
      <ProductForm onSubmit={handleSubmit} isLoading={isLoading} />
    </div>
  );
}

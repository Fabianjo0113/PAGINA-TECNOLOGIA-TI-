
"use client";

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProductSchema, type ProductData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Save } from 'lucide-react';
import Image from 'next/image';

interface ProductFormProps {
  initialData?: Partial<ProductData>;
  onSubmit: (data: ProductData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

export function ProductForm({ initialData, onSubmit, isLoading, isEditing = false }: ProductFormProps) {
  const form = useForm<ProductData>({
    resolver: zodResolver(ProductSchema),
    // Ensure all fields have a default value to prevent uncontrolled -> controlled error.
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      stock: 0,
      category: '',
      imageUrl: '',
      ...initialData,
    },
  });
  
  const imageUrl = form.watch('imageUrl');

  // Helper to check for a valid URL before attempting to render the Image component
  const isUrlValid = (url: string | undefined | null): boolean => {
    if (!url) return false;
    try {
      new URL(url.trim());
      return true;
    } catch (_) {
      return false;
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>{isEditing ? 'Editar Producto' : 'Crear Nuevo Producto'}</CardTitle>
            <CardDescription>Rellena los detalles del producto para la tienda e-lab.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre del Producto</FormLabel>
                  <FormControl><Input placeholder="Ej: Memoria RAM 8GB DDR4" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <FormControl><Textarea placeholder="Describe el producto, sus características, compatibilidad, etc." {...field} rows={5} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Precio</FormLabel>
                      <FormControl><Input type="number" step="0.01" placeholder="0.00" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="stock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stock (Unidades disponibles)</FormLabel>
                      <FormControl><Input type="number" placeholder="0" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </div>
             <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoría</FormLabel>
                    <FormControl><Input placeholder="Ej: Componentes, Periféricos, Almacenamiento" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL de la Imagen</FormLabel>
                  <FormControl><Input placeholder="https://ejemplo.com/imagen.png" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {isUrlValid(imageUrl) && (
              <div className="flex flex-col items-center">
                  <FormLabel className="mb-2">Vista Previa</FormLabel>
                  <Image src={imageUrl!.trim()} alt="Vista previa" width={200} height={200} className="rounded-md object-cover border" 
                    onError={(e) => { e.currentTarget.src = 'https://placehold.co/200x200.png'; }}
                  />
              </div>
            )}
          </CardContent>
        </Card>
        <div className="flex justify-end">
            <Button type="submit" disabled={isLoading}>
                <Save className="mr-2 h-4 w-4" />
                {isLoading ? (isEditing ? 'Guardando cambios...' : 'Creando producto...') : (isEditing ? 'Guardar Cambios' : 'Crear Producto')}
            </Button>
        </div>
      </form>
    </Form>
  );
}

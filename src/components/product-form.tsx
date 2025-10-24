

"use client";

import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ProductSchema, type ProductData } from '@/lib/schema';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Save, PlusCircle, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ProductFormProps {
  initialData?: Partial<ProductData>;
  onSubmit: (data: ProductData) => Promise<void>;
  isLoading?: boolean;
  isEditing?: boolean;
}

export function ProductForm({ initialData, onSubmit, isLoading, isEditing = false }: ProductFormProps) {
  const form = useForm<ProductData>({
    resolver: zodResolver(ProductSchema),
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      stock: 0,
      category: '',
      condition: 'Nuevo',
      imageUrls: [],
      origen: 'Compra',
      ...initialData,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "imageUrls"
  });

  const imageUrls = form.watch('imageUrls');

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
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Categoría</FormLabel>
                        <FormControl><Input placeholder="Ej: Componentes, Periféricos" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                />
                <FormField
                  control={form.control}
                  name="condition"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Condición del Producto</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona una condición" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Nuevo">Nuevo</SelectItem>
                          <SelectItem value="Reacondicionado">Reacondicionado</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
             </div>
             <FormField
                control={form.control}
                name="origen"
                render={({ field }) => (
                <FormItem>
                    <FormLabel>Origen del Producto</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                        <SelectTrigger>
                        <SelectValue placeholder="Selecciona el origen" />
                        </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                        <SelectItem value="Compra">Compra</SelectItem>
                        <SelectItem value="Laboratorio">Recuperado de Laboratorio</SelectItem>
                        <SelectItem value="Otro">Otro</SelectItem>
                    </SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
                )}
            />
            
            <div>
              <FormLabel>URLs de Imágenes</FormLabel>
              <div className="space-y-2 mt-2">
                {fields.map((field, index) => (
                   <FormField
                    key={field.id}
                    control={form.control}
                    name={`imageUrls.${index}`}
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-2">
                          <FormControl>
                             <Input placeholder="https://ejemplo.com/imagen.png" {...field} />
                          </FormControl>
                          <Button type="button" variant="destructive" size="icon" onClick={() => remove(index)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ))}
                 <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => append("")}
                  >
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Agregar URL de Imagen
                </Button>
              </div>
            </div>

            {imageUrls && imageUrls.length > 0 && (
              <div className="space-y-4">
                <FormLabel>Vista Previa de Imágenes</FormLabel>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {imageUrls.map((url, index) => (
                    isUrlValid(url) && (
                      <div key={index} className="relative aspect-square">
                        <Image src={url.trim()} alt={`Vista previa ${index + 1}`} fill className="rounded-md object-cover border" 
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      </div>
                    )
                  ))}
                </div>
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

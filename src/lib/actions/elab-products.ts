
'use server';

import {
  saveInventarioProducto as saveProduct,
  getInventarioProductos as getProducts,
  // Las siguientes funciones aún no están implementadas en el inventario principal,
  // por lo que las mapeamos a funciones de marcador de posición por ahora.
  // En una implementación futura, se deberían crear estas funciones en admin-inventory.ts
} from './admin-inventory';
import type { InventarioProductoData, ProductData } from '@/lib/schema';
import { revalidatePath } from 'next/cache';
import { doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { ProductSchema } from '@/lib/schema';
import type { ZodIssue } from 'zod';


// Re-exportar las funciones principales
export { saveProduct, getProducts };


// --- Funciones adaptadas o mantenidas para la interfaz de e-lab ---

export async function getProduct(id: string): Promise<(ProductData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'inventarioProductos', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      // Mapeo para compatibilidad con ProductData si es necesario
      return {
        id: docSnap.id,
        name: data.nombre,
        description: data.descripcion || '', // Asegurar que description exista
        price: data.precio || 0, // Asegurar que price exista
        stock: data.stock,
        category: data.categoria,
        condition: data.condicion || 'Nuevo', // Asumir 'Nuevo' si no existe
        imageUrls: data.imageUrls || [], // Asegurar que imageUrls exista
        createdAt: (data.createdAt as any)?.toDate(),
      } as ProductData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching product from inventarioProductos: ", error);
    return null;
  }
}

export async function updateProduct(id: string, data: ProductData): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
    // Usamos ProductSchema porque la data viene del formulario de e-lab
    const validation = ProductSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }
    
    const docRef = doc(db, 'inventarioProductos', id);
    try {
        // Mapear de vuelta al esquema de InventarioProductoData
        const payloadToUpdate = {
            nombre: validation.data.name,
            descripcion: validation.data.description,
            precio: validation.data.price,
            stock: validation.data.stock,
            categoria: validation.data.category,
            condicion: validation.data.condition,
            imageUrls: validation.data.imageUrls,
        };
        
        await updateDoc(docRef, payloadToUpdate as any);
        
        revalidatePath('/admin/elab/products');
        revalidatePath(`/admin/elab/products/${id}/edit`);
        revalidatePath('/elab');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating product in inventarioProductos: ", error);
        return { error: `Failed to update product. Details: ${error.message}` };
    }
}

export async function deleteProduct(id: string): Promise<{ success?: boolean; error?: string; }> {
  if (!id) {
    return { error: "Product ID is required." };
  }
  try {
    // Apuntar a la colección correcta
    const docRef = doc(db, 'inventarioProductos', id);
    await deleteDoc(docRef);
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting product from inventarioProductos: ", error);
    return { error: `Failed to delete product. Details: ${error.message}` };
  }
}

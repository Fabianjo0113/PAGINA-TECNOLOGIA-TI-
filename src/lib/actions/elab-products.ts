
'use server';

import {
  saveInventarioProducto as saveProduct,
  getInventarioProductos as getProducts,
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
        description: data.descripcion || '',
        price: data.precio || 0,
        stock: data.stock,
        category: data.categoria,
        condition: data.condicion || 'Nuevo',
        imageUrls: data.imageUrls || [],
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
    const validation = ProductSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }
    
    const docRef = doc(db, 'inventarioProductos', id);
    try {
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
        revalidatePath('/inventario-admin/stock');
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
    const docRef = doc(db, 'inventarioProductos', id);
    await deleteDoc(docRef);
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    revalidatePath('/inventario-admin/stock');
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting product from inventarioProductos: ", error);
    return { error: `Failed to delete product. Details: ${error.message}` };
  }
}

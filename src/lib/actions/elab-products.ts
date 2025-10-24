
'use server';

import { 
    saveInventarioProducto as saveProduct, 
    getInventarioProductos as getProducts 
} from './admin-inventory';
import { db } from '@/lib/firebase';
import { ProductSchema, type ProductData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, updateDoc, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

// Re-exporting the functions from admin-inventory to centralize product management.
// Now, e-lab products will use the same data source as the main inventory.
export { getProducts, saveProduct };

export async function getProduct(id: string): Promise<(ProductData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'inventarioProductos', id); // Use 'inventarioProductos' collection
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as ProductData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching product: ", error);
    return null;
  }
}

export async function updateProduct(id: string, data: ProductData): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
  const validation = ProductSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'inventarioProductos', id); // Use 'inventarioProductos' collection
  try {
    const { id: schemaId, createdAt, ...payloadToUpdate } = validation.data;
    await updateDoc(docRef, payloadToUpdate as any);

    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    revalidatePath('/inventario-admin/stock');
    return { success: true };
  } catch (error: any) {
    console.error("Error updating product: ", error);
    return { error: `Failed to update product. Details: ${error.message}` };
  }
}

export async function deleteProduct(id: string): Promise<{ success?: boolean; error?: string; }> {
  if (!id) {
    return { error: "Product ID is required." };
  }
  try {
    const docRef = doc(db, 'inventarioProductos', id); // Use 'inventarioProductos' collection
    await deleteDoc(docRef);
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    revalidatePath('/inventario-admin/stock');
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting product: ", error);
    return { error: `Failed to delete product. Details: ${error.message}` };
  }
}

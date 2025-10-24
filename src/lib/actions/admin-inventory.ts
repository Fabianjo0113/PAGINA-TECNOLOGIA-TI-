
'use server';

import { db } from '@/lib/firebase';
import { InventarioProductoSchema, type InventarioProductoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { z } from 'zod';

/**
 * Saves a new administrative inventory product to Firestore.
 * @param {InventarioProductoData} data - The product data to save.
 * @returns {Promise<{ id?: string, error?: string, issues?: z.ZodIssue[] }>} An object with the new product's ID, or an error.
 */
export async function saveInventarioProducto(data: InventarioProductoData): Promise<{ id?: string, error?: string, issues?: z.ZodIssue[] }> {
  const validation = InventarioProductoSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  try {
    const payload = {
      ...validation.data,
      createdAt: Timestamp.now(),
    };
    const docRef = await addDoc(collection(db, 'inventarioProductos'), payload);
    revalidatePath('/inventario-admin/stock');
    revalidatePath('/admin/elab/products'); // Revalidate e-lab as well
    revalidatePath('/inventario-admin/salidas');
    return { id: docRef.id };
  } catch (error: any) {
    console.error("Error saving admin inventory product:", error);
    return { error: `Failed to save product. Details: ${error.message}` };
  }
}

/**
 * Retrieves all administrative inventory products from Firestore.
 * @returns {Promise<(InventarioProductoData & { id: string })[]>} A promise that resolves to an array of products.
 */
export async function getInventarioProductos(): Promise<(InventarioProductoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'inventarioProductos');
    const q = query(collectionRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as InventarioProductoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching admin inventory products: ", error);
    return [];
  }
}

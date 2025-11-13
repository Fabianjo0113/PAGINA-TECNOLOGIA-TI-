
'use server';

import { db } from '@/lib/firebase';
import { ProductSchema, type ProductData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, updateDoc, deleteDoc, where, writeBatch, limit } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

export async function getProducts(): Promise<(ProductData & { id: string })[]> {
  try {
    const productsCollection = collection(db, 'products');
    const q = query(productsCollection, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name || '',
        description: data.description || '',
        price: data.price || 0,
        stock: data.stock || 0,
        category: data.category || '',
        condition: data.condition || 'Nuevo',
        imageUrls: data.imageUrls || [],
        createdAt: (data.createdAt as Timestamp)?.toDate(),
        codigo: data.codigo || '',
        servitag: data.servitag || '',
        numeroActivo: data.numeroActivo || '',
        origen: data.origen || 'Compra',
      } as ProductData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching products: ", error);
    return [];
  }
}

export async function getProduct(id: string): Promise<(ProductData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'products', id);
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

export async function saveProduct(data: ProductData): Promise<{ id?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = ProductSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  try {
    const productsCollection = collection(db, 'products');
    const productPayload = {
      ...validation.data,
      createdAt: Timestamp.now(),
    };
    const docRef = await addDoc(productsCollection, productPayload);
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    revalidatePath('/inventario-admin/salidas');
    revalidatePath('/inventario-admin/entradas');
    return { id: docRef.id };
  } catch (error: any) {
    console.error("Error saving product: ", error);
    return { error: `Failed to save product. Details: ${error.message}` };
  }
}

export async function updateProduct(id: string, data: Partial<ProductData>): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
  // Use partial validation for updates
  const validation = ProductSchema.partial().safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'products', id);
  try {
    await updateDoc(docRef, validation.data);

    revalidatePath('/admin/elab/products');
    revalidatePath(`/admin/elab/products/${id}/edit`);
    revalidatePath('/elab');
    revalidatePath('/inventario-admin/salidas');
    revalidatePath('/inventario-admin/entradas');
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
    const docRef = doc(db, 'products', id);
    await deleteDoc(docRef);
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting product: ", error);
    return { error: `Failed to delete product. Details: ${error.message}` };
  }
}

export async function importProducts(data: ProductData[]): Promise<{ success: boolean; error?: string; createdCount?: number; updatedCount?: number; }> {
    let createdCount = 0;
    let updatedCount = 0;
    const BATCH_SIZE = 499;

    try {
        const productsCollection = collection(db, 'products');
        const allDocsSnapshot = await getDocs(productsCollection);
        const existingCodes = new Map<string, string>();
        allDocsSnapshot.forEach(doc => {
            const docData = doc.data() as ProductData;
            const code = docData.codigo;
            if (code) {
                existingCodes.set(code.trim().toLowerCase(), doc.id);
            }
        });

        for (let i = 0; i < data.length; i += BATCH_SIZE) {
            const batch = writeBatch(db);
            const chunk = data.slice(i, i + BATCH_SIZE);

            for (const record of chunk) {
                const validation = ProductSchema.safeParse(record);
                if (!validation.success) {
                    console.warn("Skipping invalid record for import:", validation.error);
                    continue;
                }

                const payload = { ...validation.data };
                const code = payload.codigo?.trim().toLowerCase();

                if (!code) {
                    console.warn("Skipping record without 'codigo':", payload);
                    continue;
                }
                
                const existingDocId = existingCodes.get(code);
                if (existingDocId) {
                    const docRef = doc(productsCollection, existingDocId);
                    batch.update(docRef, { ...payload, updatedAt: Timestamp.now() });
                    updatedCount++;
                } else {
                    const newDocRef = doc(productsCollection);
                    batch.set(newDocRef, { ...payload, createdAt: Timestamp.now() });
                    createdCount++;
                }
            }
            await batch.commit();
        }

        revalidatePath('/admin/elab/products');
        revalidatePath('/elab');
        return { success: true, createdCount, updatedCount };

    } catch (error: any) {
        console.error("Error importing products data:", error);
        return { success: false, error: error.message };
    }
}

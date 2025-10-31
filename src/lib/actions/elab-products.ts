
'use server';

import { db } from '@/lib/firebase';
import { ProductSchema, type ProductData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, updateDoc, deleteDoc } from 'firebase/firestore';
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

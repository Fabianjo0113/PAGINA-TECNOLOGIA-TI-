'use server';

import { ProductSchema, type ProductData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, updateDoc, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { getClientFirestore } from './common';
import apiClient from '@/lib/api-client';

const sampleProducts: Omit<ProductData, 'id'>[] = [
  { name: 'Disco Duro SSD 1TB', description: 'Unidad de estado sólido para un rendimiento ultrarrápido.', price: 250000, purchasePrice: 200000, stock: 15, category: 'Almacenamiento', condition: 'Nuevo', imageUrls: ['https://picsum.photos/seed/ssd/400/400'], codigo: 'SSD-1TB-01' },
  { name: 'Memoria RAM 16GB DDR4', description: 'Módulo de memoria para mejorar el rendimiento de tu PC.', price: 180000, purchasePrice: 150000, stock: 30, category: 'Componentes', condition: 'Nuevo', imageUrls: ['https://picsum.photos/seed/ram/400/400'], codigo: 'RAM-16GB-DDR4' },
  { name: 'Monitor LED 24" Full HD', description: 'Monitor con resolución 1080p y panel IPS.', price: 650000, purchasePrice: 550000, stock: 10, category: 'Periféricos', condition: 'Nuevo', imageUrls: ['https://picsum.photos/seed/monitor/400/400'], codigo: 'MON-24-FHD-01' },
  { name: 'Teclado Mecánico RGB', description: 'Teclado para gaming con retroiluminación RGB.', price: 320000, purchasePrice: 280000, stock: 20, category: 'Periféricos', condition: 'Nuevo', imageUrls: ['https://picsum.photos/seed/keyboard/400/400'], codigo: 'KEY-MEC-RGB-01' },
  { name: 'Mouse Inalámbrico Ergonómico', description: 'Mouse para mayor comodidad durante largas jornadas.', price: 95000, purchasePrice: 75000, stock: 50, category: 'Periféricos', condition: 'Nuevo', imageUrls: ['https://picsum.photos/seed/mouse/400/400'], codigo: 'MOU-ERG-W-01' },
  { name: 'Adaptador USB-C a HDMI', description: 'Conecta tu portátil a una pantalla externa fácilmente.', price: 60000, purchasePrice: 45000, stock: 40, category: 'Accesorios', condition: 'Nuevo', imageUrls: ['https://picsum.photos/seed/adapter/400/400'], codigo: 'ADP-USBC-HDMI' },
  { name: 'Diadema con Micrófono', description: 'Auriculares con cancelación de ruido para llamadas claras.', price: 150000, purchasePrice: 120000, stock: 25, category: 'Accesorios', condition: 'Nuevo', imageUrls: ['https://picsum.photos/seed/headset/400/400'], codigo: 'HST-NOISE-C' },
  { name: 'Cargador para Portátil Universal', description: 'Compatible con la mayoría de marcas y modelos.', price: 85000, purchasePrice: 65000, stock: 30, category: 'Accesorios', condition: 'Reacondicionado', imageUrls: ['https://picsum.photos/seed/charger/400/400'], codigo: 'CHR-UNIV-01' },
  { name: 'Switch de Red 8 Puertos Gigabit', description: 'Switch no gestionable para expandir tu red.', price: 120000, purchasePrice: 95000, stock: 18, category: 'Telecomunicaciones', condition: 'Nuevo', imageUrls: ['https://picsum.photos/seed/switch/400/400'], codigo: 'SW-GIGA-8P-01' },
];


const toISOStringOrNull = (date: any): string | null => {
    if (!date) return null;
    if (date instanceof Timestamp) return date.toDate().toISOString();
    if (date instanceof Date) return date.toISOString();
    if (typeof date === 'string' || typeof date === 'number') {
        const d = new Date(date);
        if (!isNaN(d.getTime())) return d.toISOString();
    }
    return null;
};

export async function getProducts(): Promise<(ProductData & { id: string })[]> {
  // Si la URL de la API no está configurada, seguimos usando Firebase como respaldo.
  if (!process.env.NEXT_PUBLIC_DATABASE_API_URL) {
    console.warn("process.env.NEXT_PUBLIC_DATABASE_API_URL no está configurada. Usando Firestore como fallback.");
    const db = await getClientFirestore();
    try {
      const productsCollection = collection(db, 'products');
      const q = query(productsCollection, orderBy('createdAt', 'desc'));
      let querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
          for (const productData of sampleProducts) {
              const productPayload = {
                  ...productData,
                  createdAt: Timestamp.now(),
              };
              await addDoc(productsCollection, productPayload);
          }
          querySnapshot = await getDocs(q);
          revalidatePath('/(dashboard)/elab');
      }

      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return { id: doc.id, ...data } as ProductData & { id: string };
      });
    } catch (error) {
      console.error("Error fetching products from Firestore: ", error);
      return [];
    }
  }

  // Lógica para obtener datos de tu servidor externo usando el nuevo apiClient
  try {
    const response = await apiClient.get('/products');
    // Asegúrate de que tu API devuelva un array de productos con la misma estructura.
    return response.data?.products || [];
  } catch (error) {
    console.error("Error fetching products from external API: ", error);
    // En caso de error con tu API, podrías devolver una lista vacía o manejarlo como prefieras.
    return [];
  }
}

export async function getProduct(id: string): Promise<(ProductData & { id: string }) | null> {
  const db = await getClientFirestore();
  try {
    const docRef = doc(db, 'products', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: toISOStringOrNull(data.createdAt),
      } as unknown as ProductData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching product: ", error);
    return null;
  }
}

export async function saveProduct(data: ProductData): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[] }> {
  const db = await getClientFirestore();
  const validation = ProductSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }

  try {
    const productsCollection = collection(db, 'products');
    const productPayload = {
      ...validation.data,
      createdAt: Timestamp.now(),
    };
    const docRef = await addDoc(productsCollection, productPayload);

    revalidatePath('/(dashboard)/admin/elab/products');
    revalidatePath('/(dashboard)/elab');
    revalidatePath('/(dashboard)/inventario-admin/salidas');
    revalidatePath('/(dashboard)/inventario-admin/entradas');
    return { success: true, id: docRef.id };
  } catch (error: any) {
    console.error("Error saving product: ", error);
    return { success: false, error: `Failed to save product. Details: ${error.message}` };
  }
}

export async function updateProduct(id: string, data: Partial<ProductData>): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
  const db = await getClientFirestore();
  const validation = ProductSchema.partial().safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'products', id);
  try {
    await updateDoc(docRef, validation.data);

    revalidatePath('/(dashboard)/admin/elab/products');
    revalidatePath(`/(dashboard)/admin/elab/products/${id}/edit`);
    revalidatePath('/(dashboard)/elab');
    revalidatePath('/(dashboard)/inventario-admin/salidas');
    revalidatePath('/(dashboard)/inventario-admin/entradas');
    return { success: true };
  } catch (error: any) {
    console.error("Error updating product: ", error);
    return { error: `Failed to update product. Details: ${error.message}` };
  }
}

export async function deleteProduct(id: string): Promise<{ success?: boolean; error?: string; }> {
  const db = await getClientFirestore();
  if (!id) {
    return { error: "Product ID is required." };
  }
  const docRef = doc(db, 'products', id);
  try {
    await deleteDoc(docRef);
    revalidatePath('/(dashboard)/admin/elab/products');
    revalidatePath('/(dashboard)/elab');
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting product: ", error);
    return { error: `Failed to delete product. Details: ${error.message}` };
  }
}
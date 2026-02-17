
'use server';

import { ProductSchema, type ProductData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, updateDoc, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { getClientFirestore } from './common';
import placeholderData from '../placeholder-images.json';

const getPlaceholderImage = (id: string) => {
    const image = placeholderData.placeholderImages.find(img => img.id === id);
    return image || { imageUrl: `https://picsum.photos/seed/${id}/600/600`, imageHint: 'placeholder image' };
};

const sampleProducts: Omit<ProductData, 'id'>[] = [
    {
        name: 'Aura Smartwatch',
        description: 'Un reloj inteligente elegante y moderno que monitorea tu estado físico, notificaciones y más. Con una pantalla vibrante y una batería de larga duración.',
        price: 999900,
        purchasePrice: 800000,
        stock: 20,
        category: 'Artículos Tecnológicos',
        condition: 'Nuevo',
        imageUrls: [getPlaceholderImage('tech-gadget-1').imageUrl],
        codigo: 'SW-AURA-01'
    },
    {
        name: 'EchoBuds Pro',
        description: 'Experimenta un sonido inmersivo con estos auriculares inalámbricos con cancelación de ruido. Perfectos para música, podcasts y llamadas.',
        price: 719900,
        purchasePrice: 600000,
        stock: 35,
        category: 'Artículos Tecnológicos',
        condition: 'Nuevo',
        imageUrls: [getPlaceholderImage('tech-gadget-2').imageUrl],
        codigo: 'EBP-PRO-01'
    },
    {
        name: 'Altavoz SoundWave',
        description: 'Un altavoz bluetooth portátil con graves ricos y agudos nítidos. Lleva tu música a cualquier lugar, en cualquier momento.',
        price: 359900,
        purchasePrice: 300000,
        stock: 50,
        category: 'Artículos Tecnológicos',
        condition: 'Reacondicionado',
        imageUrls: [getPlaceholderImage('tech-gadget-3').imageUrl],
        codigo: 'SPK-SW-01'
    },
    {
        name: 'Dron SkyHigh',
        description: 'Captura impresionantes imágenes aéreas con este dron de alta resolución. Fácil de volar y equipado con una cámara 4K.',
        price: 1999900,
        purchasePrice: 1700000,
        stock: 8,
        category: 'Artículos Tecnológicos',
        condition: 'Nuevo',
        imageUrls: [getPlaceholderImage('tech-gadget-4').imageUrl],
        codigo: 'DRN-SH-4K'
    },
    {
        name: 'Robot Aspirador AutoClean',
        description: 'Un robot aspirador automatizado que navega inteligentemente por tu hogar, manteniendo tus pisos impecables.',
        price: 1199900,
        purchasePrice: 1000000,
        stock: 12,
        category: 'Artículos para el Hogar',
        condition: 'Nuevo',
        imageUrls: [getPlaceholderImage('home-good-1').imageUrl],
        codigo: 'RVC-AC-01'
    },
    {
        name: 'Cafetera Inteligente MorningBrew',
        description: 'Una cafetera inteligente que prepara tu taza de café perfecta según un horario. Contrólala desde tu teléfono.',
        price: 519900,
        purchasePrice: 420000,
        stock: 25,
        category: 'Artículos para el Hogar',
        condition: 'Nuevo',
        imageUrls: [getPlaceholderImage('home-good-2').imageUrl],
        codigo: 'CM-MB-01'
    },
    {
        name: 'Purificador de Aire PureZone',
        description: 'Un purificador de aire con un diseño moderno que elimina alérgenos, polvo y olores de tu espacio vital.',
        price: 599900,
        purchasePrice: 500000,
        stock: 18,
        category: 'Artículos para el Hogar',
        condition: 'Reacondicionado',
        imageUrls: [getPlaceholderImage('home-good-3').imageUrl],
        codigo: 'AP-PZ-01'
    },
    {
        name: 'Bombillas LED Inteligentes GlowSmart',
        description: 'Un juego de bombillas LED inteligentes que pueden cambiar de color y brillo, todo controlado a través de una aplicación.',
        price: 199900,
        purchasePrice: 150000,
        stock: 100,
        category: 'Artículos para el Hogar',
        condition: 'Nuevo',
        imageUrls: [getPlaceholderImage('home-good-4').imageUrl],
        codigo: 'LED-GS-PK4'
    },
    {
        name: 'Mochila Explorador Urbano',
        description: 'Una mochila de cuero elegante y duradera con un compartimento dedicado para la computadora portátil. Perfecta para el trabajo o los viajes.',
        price: 759900,
        purchasePrice: 650000,
        stock: 22,
        category: 'Moda',
        condition: 'Nuevo',
        imageUrls: [getPlaceholderImage('fashion-item-1').imageUrl],
        codigo: 'BP-UE-LTHR'
    },
    {
        name: 'Gafas de Sol Aviador Retro',
        description: 'Clásicas gafas de sol de aviador con lentes polarizadas para proteger tus ojos y mantenerte con un aspecto genial.',
        price: 300000,
        purchasePrice: 250000,
        stock: 40,
        category: 'Moda',
        condition: 'Nuevo',
        imageUrls: [getPlaceholderImage('fashion-item-2').imageUrl],
        codigo: 'SG-AV-RTRO'
    },
    {
        name: 'Sudadera Cómoda Zenith',
        description: 'Una sudadera cómoda y elegante hecha de algodón de primera calidad. Tu nueva prenda favorita para salidas casuales.',
        price: 260000,
        purchasePrice: 200000,
        stock: 60,
        category: 'Moda',
        condition: 'Nuevo',
        imageUrls: [getPlaceholderImage('fashion-item-3').imageUrl],
        codigo: 'SW-ZNT-COT'
    },
    {
        name: 'Zapatillas Minimalistas Stride',
        description: 'Un par de zapatillas minimalistas que combinan comodidad y estilo. Lo suficientemente versátiles para cualquier ocasión.',
        price: 440000,
        purchasePrice: 380000,
        stock: 30,
        category: 'Moda',
        condition: 'Reacondicionado',
        imageUrls: [getPlaceholderImage('fashion-item-4').imageUrl],
        codigo: 'SH-STRD-MIN'
    },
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
  const db = await getClientFirestore();
  try {
    const productsCollection = collection(db, 'products');
    const q = query(productsCollection); // No orderBy
    let querySnapshot = await getDocs(q);

    // If the collection is empty, populate it with sample data.
    if (querySnapshot.empty) {
        for (const productData of sampleProducts) {
            const productPayload = {
                ...productData,
                createdAt: Timestamp.now(),
            };
            await addDoc(productsCollection, productPayload);
        }
        // Re-fetch after populating
        querySnapshot = await getDocs(q);
        revalidatePath('/elab');
    }
    
    const data = querySnapshot.docs.map(doc => {
      const docData = doc.data();
      return {
        id: doc.id,
        ...docData,
        createdAt: toISOStringOrNull(docData.createdAt),
      } as unknown as ProductData & { id: string };
    });

    // Sort in code
    data.sort((a, b) => new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime());

    return data;
  } catch (error) {
    console.error("Error fetching products from Firestore: ", error);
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

    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    revalidatePath('/inventario-admin/salidas');
    revalidatePath('/inventario-admin/entradas');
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
  const db = await getClientFirestore();
  if (!id) {
    return { error: "Product ID is required." };
  }
  const docRef = doc(db, 'products', id);
  try {
    await deleteDoc(docRef);
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting product: ", error);
    return { error: `Failed to delete product. Details: ${error.message}` };
  }
}

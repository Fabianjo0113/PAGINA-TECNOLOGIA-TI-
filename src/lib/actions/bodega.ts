
'use server';

import { db } from '@/lib/firebase';
import { BodegaItemSchema, type BodegaItemData, StockMovementSchema, type StockMovementData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, setDoc, updateDoc, deleteDoc, where, runTransaction } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { z, type ZodIssue } from 'zod';
import { toISOStringOrNull } from './utils';

export async function getBodegaItems(options: { userRegional?: string | null, isAdmin: boolean }): Promise<(BodegaItemData & { id: string })[]> {
    try {
        const itemsCollection = collection(db, 'bodega_items');
        let q;
        if (options.isAdmin && (!options.userRegional || options.userRegional === 'todos')) {
            q = query(itemsCollection);
        } else if (options.userRegional) {
            q = query(itemsCollection, where('bodegaId', '==', options.userRegional));
        } else {
            return [];
        }

        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            lastUpdated: toISOStringOrNull(doc.data().lastUpdated),
        } as BodegaItemData & { id: string }));

        // Sort in code
        data.sort((a, b) => {
            const regionalComp = (a.bodegaId || '').localeCompare(b.bodegaId || '');
            if (regionalComp !== 0) return regionalComp;
            return (a.nombre || '').localeCompare(b.nombre || '');
        });

        return data;
    } catch (error) {
        console.error("Error fetching bodega items: ", error);
        return [];
    }
}


export async function saveBodegaItem(data: BodegaItemData, id?: string): Promise<{ success: boolean, id?: string, error?: string }> {
    const validation = BodegaItemSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    
    try {
        const payload = {
            ...validation.data,
            lastUpdated: Timestamp.now(),
        };
        let docId = id;
        if (docId) {
            const docRef = doc(db, 'bodega_items', docId);
            await updateDoc(docRef, payload);
        } else {
            const docRef = await addDoc(collection(db, 'bodega_items'), payload);
            docId = docRef.id;
        }
        revalidatePath('/bodega');
        return { success: true, id: docId };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteBodegaItem(id: string): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'bodega_items', id);
        await deleteDoc(docRef);
        revalidatePath('/bodega');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function saveBodegaMovementAndUpdateStock(
  movementData: Omit<StockMovementData, 'id' | 'date'>
): Promise<{ success: boolean; error?: string }> {
  // Define a local schema that matches the input, avoiding .omit on a refined schema.
  const StockMovementActionSchema = z.object({
    productId: z.string().min(1, "Debe seleccionar un producto."),
    type: z.enum(['in', 'out']),
    quantity: z.coerce.number().min(1, 'La cantidad debe ser al menos 1.'),
    observaciones: z.string().optional(),
    precioCompra: z.coerce.number().optional(),
    supplier: z.string().optional(),
    numeroFactura: z.string().optional(),
    valorTotal: z.coerce.number().optional(),
    bodegaId: z.string().optional(),
    responsable: z.string().optional(),
    assetId: z.string().optional(),
  }).superRefine((data, ctx) => {
      if (data.type === 'in' && data.supplier !== 'Laboratorio (Recuperado)') {
          if (!data.supplier?.trim()) {
              ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  message: "El proveedor es requerido para las entradas.",
                  path: ["supplier"],
              });
          }
          if (!data.numeroFactura?.trim()) {
              ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  message: "El número de factura es requerido para las entradas.",
                  path: ["numeroFactura"],
              });
          }
      }
  });

  const validation = StockMovementActionSchema.safeParse(movementData);
  if (!validation.success) {
    return { success: false, error: "Datos de movimiento inválidos." };
  }

  const itemRef = doc(db, 'bodega_items', movementData.productId);
  const movementRef = doc(collection(db, 'bodega_movements'));

  try {
    await runTransaction(db, async (transaction) => {
      const itemDoc = await transaction.get(itemRef);
      if (!itemDoc.exists()) {
        throw new Error("El artículo de bodega no existe.");
      }

      const itemData = itemDoc.data();
      const currentStock = itemData.stock || 0;
      const quantityChange = movementData.quantity;
      
      let valorTotalMovimiento = 0;
      if (movementData.type === 'in') {
          valorTotalMovimiento = quantityChange * (movementData.precioCompra || itemData.precioUnitario || 0);
      } else {
          valorTotalMovimiento = quantityChange * (itemData.precioUnitario || 0);
      }


      let newStock;
      if (movementData.type === 'in') {
        newStock = currentStock + quantityChange;
      } else {
        newStock = currentStock - quantityChange;
        if (newStock < 0) {
          throw new Error("Stock insuficiente para registrar la salida.");
        }
      }

      // 1. Update the stock on the item
      transaction.update(itemRef, { stock: newStock, lastUpdated: Timestamp.now() });

      // 2. Create the movement record
      transaction.set(movementRef, {
        ...movementData,
        valorTotal: valorTotalMovimiento,
        date: Timestamp.now(),
      });
    });

    revalidatePath('/bodega');
    revalidatePath('/bodega/historial');
    revalidatePath('/bodega/informes');
    return { success: true };
  } catch (error: any) {
    console.error("Error saving bodega movement:", error);
    return { success: false, error: error.message };
  }
}

export async function getBodegaMovements(): Promise<(StockMovementData & { id: string })[]> {
    try {
        const movementsCollection = collection(db, 'bodega_movements');
        const q = query(movementsCollection);

        const querySnapshot = await getDocs(q);

        const data = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                date: toISOStringOrNull(data.date),
            } as StockMovementData & { id: string };
        });

        // Sort in code
        data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        return data;

    } catch (error) {
        console.error("Error fetching bodega movements:", error);
        return [];
    }
}

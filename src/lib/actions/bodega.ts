

'use server';

import { db } from '@/lib/firebase';
import { BodegaItemSchema, type BodegaItemData, StockMovementSchema, type StockMovementData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, setDoc, updateDoc, deleteDoc, where, runTransaction } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { toISOStringOrNull } from './utils';

export async function getBodegaItems(options: { userRegional?: string | null, isAdmin: boolean }): Promise<(BodegaItemData & { id: string })[]> {
    try {
        const itemsCollection = collection(db, 'bodega_items');
        let q;
        if (options.isAdmin && (!options.userRegional || options.userRegional === 'todos')) {
            // Admin sees all, ordered by bodega then name
            q = query(itemsCollection, orderBy('bodegaId', 'asc'), orderBy('nombre', 'asc'));
        } else if (options.userRegional) {
            // User sees only their regional's items, or admin filters by a regional
            q = query(itemsCollection, where('bodegaId', '==', options.userRegional), orderBy('nombre', 'asc'));
        } else {
            // No regional provided and not an admin, return empty to prevent data leakage
            return [];
        }

        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            lastUpdated: toISOStringOrNull(doc.data().lastUpdated),
        } as BodegaItemData & { id: string }));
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
  const validation = StockMovementSchema.omit({ id: true, date: true }).safeParse(movementData);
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

      const currentStock = itemDoc.data().stock || 0;
      const quantityChange = movementData.quantity;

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
        date: Timestamp.now(),
      });
    });

    revalidatePath('/bodega');
    revalidatePath('/bodega/historial');
    return { success: true };
  } catch (error: any) {
    console.error("Error saving bodega movement:", error);
    return { success: false, error: error.message };
  }
}

export async function getBodegaMovements(): Promise<(StockMovementData & { id: string })[]> {
    try {
        const movementsCollection = collection(db, 'bodega_movements');
        const q = query(movementsCollection, orderBy('date', 'desc'));
        const querySnapshot = await getDocs(q);

        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                date: toISOStringOrNull(data.date),
            } as StockMovementData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching bodega movements:", error);
        return [];
    }
}

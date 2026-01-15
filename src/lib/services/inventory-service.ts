
'use server';

import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, updateDoc, writeBatch, getDoc, where } from 'firebase/firestore';
import type { InventarioEquipoData, StockMovementData } from '@/lib/schema';

// This helper ensures all date-like fields are converted to a serializable format (ISO string) or null.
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


// This function now acts as our direct database access layer for fetching inventory.
export async function fetchInventoryFromDB(): Promise<(InventarioEquipoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'inventario');
    // Updated query to filter by main equipment types
    const q = query(
        collectionRef, 
        orderBy('nombreEquipo', 'asc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      // Apply the date conversion to all potential date fields to ensure serialization.
      return {
        id: doc.id,
        ...data,
        createdAt: toISOStringOrNull(data.createdAt),
        fechaCompra: toISOStringOrNull(data.fechaCompra),
        fechaGarantia: toISOStringOrNull(data.fechaGarantia),
        ultimoLogin: toISOStringOrNull(data.ultimoLogin),
        ultimoArranque: toISOStringOrNull(data.ultimoArranque),
        ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
        fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
      } as InventarioEquipoData & { id: string };
    }).filter(item => {
        // Post-fetch filter to ensure we only show main computing equipment
        const mainTypes = ["COMPUTADOR", "LAPTOP", "TODO EN UNO", "SERVIDOR", "ESCRITORIO"];
        return item.tipo && mainTypes.includes(item.tipo.toUpperCase());
    });
  } catch (error) {
    console.error("Error fetching inventory items from DB: ", error);
    return [];
  }
}

// This function now acts as our direct database access layer for fetching movements.
// Currently, it's a placeholder as movements are in local storage, but it's ready for migration.
export async function fetchMovementsFromDB(): Promise<StockMovementData[]> {
    try {
      const collectionRef = collection(db, 'stockMovements');
      const q = query(collectionRef, orderBy('date', 'desc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          date: (data.date as Timestamp).toDate().toISOString(),
        } as StockMovementData;
      });
    } catch (error) {
        console.error("Error fetching stock movements from DB:", error);
        return [];
    }
}

// This function updates the stock for a single product.
export async function updateProductStockInDB(productId: string, newStock: number): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'inventario', productId);
        await updateDoc(docRef, { stock: newStock });
        return { success: true };
    } catch (error: any) {
        console.error("Error updating product stock in DB:", error);
        return { success: false, error: error.message };
    }
}

// This function saves a new stock movement.
export async function saveMovementToDB(movement: Omit<StockMovementData, 'id'>): Promise<{ success: boolean; error?: string, id?: string }> {
    try {
        const collectionRef = collection(db, 'stockMovements');
        const docRef = await addDoc(collectionRef, {
            ...movement,
            date: Timestamp.fromDate(new Date(movement.date)), // Use server timestamp for consistency
        });
        return { success: true, id: docRef.id };
    } catch (error: any) {
        console.error("Error saving movement to DB:", error);
        return { success: false, error: error.message };
    }
}

export async function batchUpdateStockInDB(updates: { productId: string; newStock: number }[]): Promise<{ success: boolean; error?: string }> {
    const batch = writeBatch(db);
    updates.forEach(({ productId, newStock }) => {
        const docRef = doc(db, 'inventario', productId);
        batch.update(docRef, { stock: newStock });
    });
    try {
        await batch.commit();
        return { success: true };
    } catch (error: any) {
        console.error("Error in batch stock update:", error);
        return { success: false, error: error.message };
    }
}

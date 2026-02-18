
import { db } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, updateDoc, writeBatch, getDoc, where } from 'firebase/firestore';
import type { InventarioEquipoData, StockMovementData } from '@/lib/schema';


// This function now acts as our direct database access layer for fetching movements.
export async function fetchMovementsFromDB(): Promise<StockMovementData[]> {
    try {
      const collectionRef = collection(db, 'stockMovements');
      const q = query(collectionRef); // No orderBy
      const querySnapshot = await getDocs(q);
      const movements = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          date: (data.date as Timestamp).toDate().toISOString(),
        } as StockMovementData;
      });
      // Sort in code
      movements.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      return movements;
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


'use server';

import { db } from '@/lib/firebase';
import { InventarioEquipoSchema, InventarioProductoFormSchema, type InventarioEquipoData, type StockMovementData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, updateDoc, deleteDoc, writeBatch, where, limit, getDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { scheduleNextMaintenance } from './maintenance-schedule';
import { auth } from '@/lib/firebase'; // Import auth to get current user
import { fetchInventoryFromDB, fetchMovementsFromDB, saveMovementToDB, updateProductStockInDB } from '../services';

// Helper to convert Firestore Timestamp or other date formats to an ISO string, or null.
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

// Helper function to compare old and new data to find changes
function getChanges(oldData: Partial<InventarioEquipoData>, newData: Partial<InventarioEquipoData>): Record<string, { from: any; to: any }> {
    const changes: Record<string, { from: any; to: any }> = {};
    const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);

    allKeys.forEach(key => {
        const oldValue = oldData[key as keyof typeof oldData];
        const newValue = newData[key as keyof typeof newData];
        if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
            changes[key] = { from: oldValue, to: newValue };
        }
    });

    return changes;
}

export async function getInventarioEquipos(): Promise<(InventarioEquipoData & { id: string })[]> {
    return await fetchInventoryFromDB();
}

export async function getStockMovements(): Promise<StockMovementData[]> {
    return await fetchMovementsFromDB();
}

export async function saveStockMovement(movement: Omit<StockMovementData, 'id'>): Promise<{ success: boolean; error?: string; }> {
    const product = (await getInventarioEquipos()).find(p => p.id === movement.productId);
    if (!product) {
        return { success: false, error: "Producto no encontrado." };
    }
    
    const currentStock = product.stock || 0;
    let newStock;

    if (movement.type === 'in') {
        newStock = currentStock + movement.quantity;
    } else {
        if (currentStock < movement.quantity) {
            return { success: false, error: `Stock insuficiente para ${product.nombre}.` };
        }
        newStock = currentStock - movement.quantity;
    }

    const stockUpdateResult = await updateProductStockInDB(movement.productId, newStock);
    if (!stockUpdateResult.success) {
        return { success: false, error: stockUpdateResult.error };
    }
    
    const movementSaveResult = await saveMovementToDB(movement);
    if (!movementSaveResult.success) {
        // Attempt to revert stock change if movement save fails
        await updateProductStockInDB(movement.productId, currentStock);
        return { success: false, error: movementSaveResult.error };
    }
    
    revalidatePath('/inventario-admin/entradas');
    revalidatePath('/inventario-admin/salidas');
    revalidatePath('/inventario-admin/devoluciones');
    revalidatePath('/inventario-admin/recuperados');

    return { success: true };
}


export async function saveInventarioEquipo(data: Omit<InventarioEquipoData, 'id'>): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[], message?: string }> {
  // Use the simpler form schema for initial validation as it's less strict
  const validation = InventarioProductoFormSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }
  
  try {
    const payload = {
      ...validation.data,
      fechaCompra: (data.fechaCompra && !isNaN(new Date(data.fechaCompra).getTime())) ? Timestamp.fromDate(new Date(data.fechaCompra)) : null,
      fechaGarantia: (data.fechaGarantia && !isNaN(new Date(data.fechaGarantia).getTime())) ? Timestamp.fromDate(new Date(data.fechaGarantia)) : null,
      origen: data.origen || 'Compra', // Set a default if not provided
      precioCompra: data.precioCompra || 0,
    };
    
    const serial = payload.serial?.trim().toLowerCase();
    
    if (serial) {
        const existingQuery = query(collection(db, 'inventario'), where('serial', '==', serial));
        const existingDocs = await getDocs(existingQuery);
        
        if (!existingDocs.empty) {
            const docRef = existingDocs.docs[0].ref;
            await updateDoc(docRef, { ...payload, updatedAt: Timestamp.now() } as any);
            revalidatePath('/inventario');
            revalidatePath('/inventario-admin/salidas');
            return { success: true, id: docRef.id, message: `Equipo con serial ${serial} ya existía. Se actualizaron sus datos.` };
        }
    }

    // If no serial or serial doesn't exist, create a new document
    const docRef = await addDoc(collection(db, 'inventario'), { ...payload, createdAt: Timestamp.now() });

    if (payload.fechaCompra) {
        await scheduleNextMaintenance(
            payload.cargo || 'N/A',
            (payload.fechaCompra as Timestamp).toDate(),
            payload.ubicacion || 'No especificado'
        );
    }
    
    revalidatePath('/inventario');
    revalidatePath('/inventario-admin/salidas');
    return { success: true, id: docRef.id };

  } catch (error: any) {
    console.error("Error saving inventory item: ", error);
    return { success: false, error: `Failed to save item. Details: ${error.message}` };
  }
}

export async function updateInventarioEquipo(id: string, data: InventarioEquipoData): Promise<{ success: boolean; error?: string }> {
    const validation = InventarioEquipoSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    const docRef = doc(db, 'inventario', id);
    try {
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
            return { success: false, error: "El equipo no existe." };
        }
        const oldData = docSnap.data();

        const dataToUpdate = {
            ...validation.data,
            fechaCompra: validation.data.fechaCompra ? Timestamp.fromDate(new Date(validation.data.fechaCompra)) : null,
            fechaGarantia: validation.data.fechaGarantia ? Timestamp.fromDate(new Date(validation.data.fechaGarantia)) : null,
            ultimoLogin: new Date().toISOString(), // Update ultimoLogin on every edit
        };

        const changes = getChanges(oldData, dataToUpdate);
        
        // Use a batch to ensure atomicity
        const batch = writeBatch(db);

        // 1. Update the main document
        batch.update(docRef, dataToUpdate as any);

        // 2. Add a record to the history subcollection
        if (Object.keys(changes).length > 0) {
            const historyRef = doc(collection(docRef, "historial"));
            batch.set(historyRef, {
                usuario_cambio: auth.currentUser?.email || 'Sistema', // Best effort to get user
                fecha: Timestamp.now(),
                cambios: changes
            });
        }
        
        await batch.commit();

        revalidatePath('/inventario');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating inventory item:", error);
        return { success: false, error: error.message };
    }
}


export async function deleteInventarioEquipo(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'inventario', id);
        await deleteDoc(docRef);
        revalidatePath('/inventario');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting inventory item:", error);
        return { success: false, error: error.message };
    }
}

export async function deleteMultipleInventarioEquipos(ids: string[]): Promise<{ success: boolean; error?: string; deletedCount?: number }> {
    if (!ids || ids.length === 0) {
        return { success: false, error: 'No IDs provided' };
    }

    const batch = writeBatch(db);
    ids.forEach(id => {
        const docRef = doc(db, 'inventario', id);
        batch.delete(docRef);
    });

    try {
        await batch.commit();
        revalidatePath('/inventario');
        return { success: true, deletedCount: ids.length };
    } catch (error: any) {
        console.error("Error deleting multiple inventory items:", error);
        return { success: false, error: error.message };
    }
}

export async function importInventarioEquipos(data: InventarioEquipoData[]): Promise<{ success: boolean; error?: string; createdCount?: number; updatedCount?: number; }> {
    let createdCount = 0;
    let updatedCount = 0;
    const BATCH_SIZE = 499;

    try {
        const inventarioCollection = collection(db, 'inventario');
        const allDocsSnapshot = await getDocs(inventarioCollection);
        const existingSerials = new Map<string, string>();
        allDocsSnapshot.forEach(doc => {
            const docData = doc.data() as InventarioEquipoData;
            const serial = docData.serial;
            if (serial) {
                existingSerials.set(serial.trim().toLowerCase(), doc.id);
            }
        });

        for (let i = 0; i < data.length; i += BATCH_SIZE) {
            const batch = writeBatch(db);
            const chunk = data.slice(i, i + BATCH_SIZE);

            for (const record of chunk) {
                const validation = InventarioEquipoSchema.safeParse(record);
                if (!validation.success) {
                    console.warn("Skipping invalid record for import:", validation.error);
                    continue;
                }

                const payload = {
                    ...validation.data,
                    fechaCompra: validation.data.fechaCompra ? Timestamp.fromDate(new Date(validation.data.fechaCompra)) : null,
                    fechaVencimiento: (validation.data as any).fechaVencimiento ? Timestamp.fromDate(new Date((validation.data as any).fechaVencimiento)) : null,
                };
                
                const serial = payload.serial?.trim().toLowerCase();
                if (!serial) {
                    console.warn("Skipping record without 'serial':", payload);
                    continue;
                }
                
                const existingDocId = existingSerials.get(serial);
                if (existingDocId) {
                    const docRef = doc(inventarioCollection, existingDocId);
                    batch.update(docRef, { ...payload, updatedAt: Timestamp.now() });
                    updatedCount++;
                } else {
                    const newDocRef = doc(inventarioCollection);
                    batch.set(newDocRef, { ...payload, createdAt: Timestamp.now() });
                    createdCount++;
                }
            }
            await batch.commit();
        }

        revalidatePath('/inventario');
        return { success: true, createdCount, updatedCount };

    } catch (error: any) {
        console.error("Error importing inventory data:", error);
        return { success: false, error: error.message };
    }
}


export async function findInventarioByCedula(cedula: string): Promise<(InventarioEquipoData & { id: string }) | null> {
  if (!cedula || cedula.trim() === '') {
      return null;
  }
  try {
      const inventarioCollection = collection(db, 'inventario');
      const q = query(inventarioCollection, where("cedula", "==", cedula.trim()));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) return null;

      const allItems = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as (InventarioEquipoData & { id: string })));
      
      const foundItem = allItems
          .filter(item => {
              const tipo = item.tipo?.toLowerCase();
              return tipo === 'portátil' || tipo === 'escritorio' || tipo === 'todo en uno';
          })
          .sort((a, b) => ((b.createdAt as any)?.toDate()?.getTime() || 0) - ((a.createdAt as any)?.toDate()?.getTime() || 0))[0];


      if (!foundItem) return null;
      
      const createdAt = foundItem.createdAt ? (foundItem.createdAt as unknown as Timestamp)?.toDate() : undefined;
      const fechaCompra = foundItem.fechaCompra ? (foundItem.fechaCompra as unknown as Timestamp)?.toDate() : undefined;
      const fechaGarantia = foundItem.fechaGarantia ? (foundItem.fechaGarantia as unknown as Timestamp)?.toDate() : undefined;


      return {
          ...foundItem,
          createdAt,
          fechaCompra,
          fechaGarantia,
      };
  } catch (error) {
      console.error("Error fetching inventory by cedula: ", error);
      return null;
  }
}

export async function getInventarioEquiposByCedula(cedula: string): Promise<(InventarioEquipoData & { id: string })[]> {
    if (!cedula || cedula.trim() === '') {
        return [];
    }
    try {
        const inventarioCollection = collection(db, 'inventario');
        const q = query(inventarioCollection, where("cedula", "==", cedula.trim()));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) return [];

        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            const createdAt = data.createdAt ? (data.createdAt as unknown as Timestamp)?.toDate() : undefined;
            const fechaCompra = data.fechaCompra ? (data.fechaCompra as unknown as Timestamp)?.toDate() : undefined;
            const fechaGarantia = data.fechaGarantia ? (data.fechaGarantia as unknown as Timestamp)?.toDate() : undefined;

            return {
                id: doc.id,
                ...data,
                createdAt,
                fechaCompra,
                fechaGarantia,
            } as InventarioEquipoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching inventory by cedula: ", error);
        return [];
    }
}


export async function findInventarioById(id: string): Promise<(InventarioEquipoData & { id: string }) | null> {
    if (!id) {
        return null;
    }
    try {
        const docRef = doc(db, 'inventario', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            const createdAt = data.createdAt ? (data.createdAt as Timestamp).toDate() : undefined;
            const fechaCompra = data.fechaCompra ? (data.fechaCompra as Timestamp).toDate() : undefined;
            const fechaGarantia = data.fechaGarantia ? (data.fechaGarantia as Timestamp).toDate() : undefined;

            return {
                id: docSnap.id,
                ...data,
                createdAt,
                fechaCompra,
                fechaGarantia,
            } as InventarioEquipoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching inventory by ID:", error);
        return null;
    }
}

export async function findInventarioBySerial(serial: string): Promise<(InventarioEquipoData & { id: string }) | null> {
    if (!serial || serial.trim() === '') {
        return null;
    }
    try {
        const inventarioCollection = collection(db, 'inventario');
        const q = query(inventarioCollection, where("serial", "==", serial.trim()));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) return null;

        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        
        const createdAt = data.createdAt ? (data.createdAt as unknown as Timestamp)?.toDate() : undefined;
        const fechaCompra = data.fechaCompra ? (data.fechaCompra as unknown as Timestamp)?.toDate() : undefined;
        const fechaGarantia = data.fechaGarantia ? (data.fechaGarantia as unknown as Timestamp)?.toDate() : undefined;

        return {
            id: docSnap.id,
            ...data,
            createdAt,
            fechaCompra,
            fechaGarantia,
        } as InventarioEquipoData & { id: string };

    } catch (error) {
        console.error("Error fetching inventory by serial: ", error);
        return null;
    }
}

export async function importStockMovements(movements: Omit<StockMovementData, 'id'>[]): Promise<{ success: boolean; error?: string; count?: number; }> {
    const batch = writeBatch(db);
    let count = 0;
    
    const productsCollection = collection(db, 'inventario');

    for (const movement of movements) {
        // Basic validation
        if (!movement.productId || !movement.quantity || movement.quantity <= 0) {
            console.warn("Skipping invalid movement for import:", movement);
            continue;
        }

        const newMovement: StockMovementData = {
            ...movement,
            id: new Date().toISOString() + Math.random(), // This is temporary, will be replaced by Firestore ID
        };
        
        const docRef = doc(productsCollection, movement.productId);
        const productDoc = await getDoc(docRef);

        if (productDoc.exists()) {
            const currentStock = productDoc.data().stock || 0;
            const newStock = currentStock + newMovement.quantity;
            batch.update(docRef, { stock: newStock });
            
            // Note: In a real app, you'd save the movement to a 'movements' collection.
            // Since the current app uses localStorage for movements, we can't add to it from the server.
            // This action will just update the stock.
            count++;
        } else {
            console.warn(`Product with ID ${movement.productId} not found. Skipping stock movement.`);
        }
    }

    try {
        await batch.commit();
        revalidatePath('/inventario');
        revalidatePath('/inventario-admin/salidas');
        return { success: true, count };
    } catch (error: any) {
        console.error("Error importing stock movements:", error);
        return { success: false, error: error.message };
    }
}


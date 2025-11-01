'use server';

import { db } from '@/lib/firebase';
import { InventarioEquipoSchema, type InventarioEquipoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, updateDoc, deleteDoc, writeBatch, where, limit, getDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { scheduleNextMaintenance } from './maintenance-schedule';

export async function getInventarioEquipos(): Promise<(InventarioEquipoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'inventario');
    const q = query(collectionRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      // Safe date conversion
      const createdAt = data.createdAt ? (data.createdAt as Timestamp).toDate() : undefined;
      const fechaCompra = data.fechaCompra ? (data.fechaCompra as Timestamp).toDate() : undefined;
      const fechaGarantia = data.fechaGarantia ? (data.fechaGarantia as Timestamp).toDate() : undefined;

      return {
        id: doc.id,
        ...data,
        createdAt,
        fechaCompra,
        fechaGarantia,
      } as InventarioEquipoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching inventory items: ", error);
    return [];
  }
}

export async function saveInventarioEquipo(data: InventarioEquipoData): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[], message?: string }> {
  const validation = InventarioEquipoSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }
  
  try {
    const payload = {
      ...validation.data,
      fechaCompra: validation.data.fechaCompra ? Timestamp.fromDate(new Date(validation.data.fechaCompra)) : null,
      fechaGarantia: validation.data.fechaGarantia ? Timestamp.fromDate(new Date(validation.data.fechaGarantia)) : null,
    };
    
    const serial = payload.serial?.trim().toLowerCase();
    
    if (serial) {
        const existingQuery = query(collection(db, 'inventario'), where('serial', '==', serial));
        const existingDocs = await getDocs(existingQuery);
        
        if (!existingDocs.empty) {
            const existingDoc = existingDocs.docs[0];
            const existingData = existingDoc.data() as InventarioEquipoData;
            
            // Merge `dispositivosAdicionales`
            const existingPeripherals = new Map((existingData.dispositivosAdicionales || []).map(p => [p.serial, p]));
            let updated = false;

            for (const newPeripheral of payload.dispositivosAdicionales || []) {
                if (newPeripheral.serial && !existingPeripherals.has(newPeripheral.serial)) {
                    existingPeripherals.set(newPeripheral.serial, newPeripheral);
                    updated = true;
                }
            }
            
            if (updated) {
                 const mergedPeripherals = Array.from(existingPeripherals.values());
                 await updateDoc(existingDoc.ref, { ...payload, dispositivosAdicionales: mergedPeripherals });
                 revalidatePath('/inventario');
                 return { success: true, id: existingDoc.id, message: `Equipo con serial ${serial} ya existía. Se actualizaron sus periféricos.` };
            } else {
                 return { success: true, id: existingDoc.id, message: `Equipo con serial ${serial} ya existe. No se encontraron nuevos periféricos para agregar.` };
            }
        }
    }

    // If no serial or serial doesn't exist, create a new document
    const docRef = await addDoc(collection(db, 'inventario'), { ...payload, createdAt: Timestamp.now() });

    const maintenanceDate = payload.fechaCompra ? (payload.fechaCompra as Timestamp).toDate() : new Date();
    await scheduleNextMaintenance(
        payload.cargo || 'N/A',
        maintenanceDate,
        payload.ubicacion || 'No especificado'
    );
    
    revalidatePath('/inventario');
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
        await updateDoc(docRef, {
            ...validation.data,
            fechaCompra: validation.data.fechaCompra ? Timestamp.fromDate(new Date(validation.data.fechaCompra)) : null,
            fechaGarantia: validation.data.fechaGarantia ? Timestamp.fromDate(new Date(validation.data.fechaGarantia)) : null,
        } as any);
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

    try {
        const inventarioCollection = collection(db, 'inventario');
        const allDocsSnapshot = await getDocs(inventarioCollection);
        const existingSerials = new Map<string, { id: string, data: InventarioEquipoData }>();
        allDocsSnapshot.forEach(doc => {
            const docData = doc.data() as InventarioEquipoData;
            const serial = docData.serial;
            if (serial) {
                existingSerials.set(serial.trim().toLowerCase(), { id: doc.id, data: docData });
            }
        });

        for (const record of data) {
            const batch = writeBatch(db); 

            if (!record || typeof record !== 'object') {
                console.warn("Skipping invalid record for import (not an object):", record);
                continue;
            }

            const validation = InventarioEquipoSchema.safeParse(record);
            if (validation.success) {
                const payload = {
                    ...validation.data,
                    fechaCompra: validation.data.fechaCompra ? Timestamp.fromDate(new Date(validation.data.fechaCompra)) : null,
                    fechaVencimiento: (validation.data as any).fechaVencimiento ? Timestamp.fromDate(new Date((validation.data as any).fechaVencimiento)) : null,
                };
                
                const serial = payload.serial?.trim().toLowerCase();

                if (serial && existingSerials.has(serial)) {
                    const existingDoc = existingSerials.get(serial)!;
                    const docRef = doc(db, 'inventario', existingDoc.id);

                    const existingPeripherals = new Map((existingDoc.data.dispositivosAdicionales || []).map(p => [p.serial, p]));
                    (payload.dispositivosAdicionales || []).forEach(newP => {
                        if (newP.serial && !existingPeripherals.has(newP.serial)) {
                            existingPeripherals.set(newP.serial, newP);
                        }
                    });
                    const mergedPeripherals = Array.from(existingPeripherals.values());

                    batch.update(docRef, { ...payload, dispositivosAdicionales: mergedPeripherals, updatedAt: Timestamp.now() });
                    updatedCount++;
                } else {
                    const newDocRef = doc(collection(db, 'inventario'));
                    batch.set(newDocRef, { ...payload, createdAt: Timestamp.now() });
                    createdCount++;
                }
                await batch.commit();
            } else {
                console.warn("Skipping invalid record for import:", validation.error);
            }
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


'use server';

import { db } from '@/lib/firebase';
import { InventarioEquipoSchema, type InventarioEquipoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, setDoc, updateDoc, where, limit, deleteDoc, writeBatch, getDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { scheduleNextMaintenance } from './maintenance-schedule';
import { auth } from '@/lib/firebase';
import { saveMovementToDB } from '../services/inventory-service';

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
            changes[key] = { 
                from: oldValue === undefined ? null : oldValue, 
                to: newValue === undefined ? null : newValue 
            };
        }
    });

    return changes;
}

export async function saveInventarioEquipo(data: Omit<InventarioEquipoData, 'id'>): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[], message?: string }> {
  const validation = InventarioEquipoSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }
  
  try {
    const payload = {
      ...validation.data,
      nombreEquipo: validation.data.nombreEquipo || validation.data.nombre, // Fallback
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

export async function updateInventarioEquipo(id: string, data: Partial<InventarioEquipoData>): Promise<{ success: boolean; error?: string }> {
    const validation = InventarioEquipoSchema.partial().safeParse(data);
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

        const dataToUpdate: Record<string, any> = {};
        // Iterate over the validated data and prepare it for Firestore
        for (const key in validation.data) {
            if (Object.prototype.hasOwnProperty.call(validation.data, key)) {
                const value = validation.data[key as keyof typeof validation.data];
                 if (value === undefined) {
                  // Firestore does not support 'undefined', so we explicitly convert to null
                  dataToUpdate[key] = null;
                } else if ((key === 'fechaCompra' || key === 'fechaGarantia') && value && !isNaN(new Date(value as any).getTime())) {
                    dataToUpdate[key] = Timestamp.fromDate(new Date(value as any));
                } else {
                    dataToUpdate[key] = value;
                }
            }
        }
        
        // Ensure nombreEquipo is set
        if (dataToUpdate.nombre) {
            dataToUpdate.nombreEquipo = dataToUpdate.nombre;
        }

        const changes = getChanges(oldData, dataToUpdate);

        const batch = writeBatch(db);

        // 1. Update the main document
        batch.update(docRef, dataToUpdate);

        // 2. Add a record to the root 'historial' collection
        if (Object.keys(changes).length > 0) {
            const historyRef = doc(collection(db, "historial"));
            batch.set(historyRef, {
                id_activo: id,
                usuario_cambio: auth.currentUser?.email || 'Sistema',
                fecha: Timestamp.now(),
                tipo_evento: "EDICION",
                descripcion: `Se actualizaron datos del activo.`,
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

export async function importInventarioEquipos(data: InventarioEquipoData[]): Promise<{ success: boolean; error?: string; createdCount?: number; updatedCount?: number; skippedCount?: number; }> {
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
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
                    skippedCount++;
                    continue;
                }

                const payload = { ...validation.data };
                
                // Ensure nombreEquipo is set, falling back to nombre, then generating from serial
                if (!payload.nombreEquipo) {
                    payload.nombreEquipo = payload.nombre || `Equipo sin nombre - ${payload.serial || ''}`;
                }

                // Dynamically set estado based on whether a user is assigned
                const tieneUsuario = payload.usuarioAsignado && payload.usuarioAsignado.trim() !== '';
                payload.estado = tieneUsuario ? 'Activo' : 'En bodega';
                
                const serial = payload.serial?.trim().toLowerCase();
                if (!serial) {
                    console.warn("Skipping record without 'serial':", payload);
                    skippedCount++;
                    continue;
                }
                
                const existingDocId = existingSerials.get(serial);
                
                const dataToSave = {
                    ...payload,
                    fechaCompra: (payload.fechaCompra && !isNaN(new Date(payload.fechaCompra).getTime())) ? Timestamp.fromDate(new Date(payload.fechaCompra)) : null,
                    fechaGarantia: (payload.fechaGarantia && !isNaN(new Date(payload.fechaGarantia).getTime())) ? Timestamp.fromDate(new Date(payload.fechaGarantia)) : null,
                    dispositivosAdicionales: payload.dispositivosAdicionales || [],
                };
                
                if (existingDocId) {
                    const docRef = doc(inventarioCollection, existingDocId);
                    batch.update(docRef, { ...dataToSave, updatedAt: Timestamp.now() });
                    updatedCount++;
                } else {
                    const newDocRef = doc(inventarioCollection);
                    batch.set(newDocRef, { ...dataToSave, createdAt: Timestamp.now() });
                    createdCount++;
                }
            }
            await batch.commit();
        }

        revalidatePath('/inventario');
        return { success: true, createdCount, updatedCount, skippedCount };

    } catch (error: any) {
        console.error("Error importing inventory data:", error);
        return { success: false, error: error.message };
    }
}

export async function getProductsForInventoryAdmin(): Promise<(InventarioEquipoData & { id: string })[]> {
  try {
    const productsCollection = collection(db, 'products');
    const q = query(productsCollection, orderBy('nombre', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
      } as InventarioEquipoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching products for admin: ", error);
    return [];
  }
}

export async function findInventarioById(id: string): Promise<(InventarioEquipoData & { id: string }) | null> {
    if (!id) return null;
    try {
        const docRef = doc(db, 'inventario', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                 fechaCompra: toISOStringOrNull(data.fechaCompra),
                fechaGarantia: toISOStringOrNull(data.fechaGarantia),
                ultimoLogin: toISOStringOrNull(data.ultimoLogin),
                ultimoArranque: toISOStringOrNull(data.ultimoArranque),
                ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
                fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
            } as InventarioEquipoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching inventory item by ID:", error);
        return null;
    }
}

export async function findInventarioBySerial(serial: string): Promise<(InventarioEquipoData & { id: string }) | null> {
    if (!serial || serial.trim() === '') {
        return null;
    }
    try {
        const inventarioCollection = collection(db, 'inventario');
        const q = query(inventarioCollection, where('serial', '==', serial.trim()));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return null;
        }

        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            fechaCompra: toISOStringOrNull(data.fechaCompra),
            fechaGarantia: toISOStringOrNull(data.fechaGarantia),
            ultimoLogin: toISOStringOrNull(data.ultimoLogin),
            ultimoArranque: toISOStringOrNull(data.ultimoArranque),
            ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
            fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
        } as InventarioEquipoData & { id: string };

    } catch (error) {
        console.error("Error finding inventory by serial:", error);
        return null;
    }
}

export async function getInventarioEquipos(): Promise<(InventarioEquipoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'inventario');
    const q = query(collectionRef, orderBy('nombreEquipo', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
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
    });
  } catch (error) {
    console.error("Error fetching inventory items: ", error);
    return [];
  }
}

export async function getInventarioEquiposByCedula(cedula: string): Promise<(InventarioEquipoData & { id: string })[]> {
    if (!cedula) return [];
    try {
        const q = query(collection(db, 'inventario'), where('cedula', '==', cedula.trim()));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
            } as InventarioEquipoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching inventory by cedula:", error);
        return [];
    }
}

export async function importStockMovements(movements: Omit<StockMovementData, 'id' | 'date'>[]): Promise<{ success: boolean; error?: string, count?: number }> {
    const batch = writeBatch(db);
    
    for (const movement of movements) {
        const productRef = doc(db, 'inventario', movement.productId);
        const productSnap = await getDoc(productRef);

        if (!productSnap.exists()) {
            console.warn(`Product with ID ${movement.productId} not found. Skipping movement.`);
            continue;
        }

        const currentStock = productSnap.data().stock || 0;
        const newStock = movement.type === 'in' ? currentStock + movement.quantity : currentStock - movement.quantity;
        
        batch.update(productRef, { stock: newStock });

        const movementRef = doc(collection(db, 'stockMovements'));
        batch.set(movementRef, {
            ...movement,
            date: Timestamp.now(),
        });
    }

    try {
        await batch.commit();
        revalidatePath('/inventario-admin/recuperados');
        revalidatePath('/inventario-admin/informes');
        return { success: true, count: movements.length };
    } catch (error: any) {
        console.error("Error importing stock movements:", error);
        return { success: false, error: error.message };
    }
}

export async function getInventarioHistory(equipoId: string): Promise<any[]> {
    if (!equipoId) return [];
    try {
        const historyCollection = collection(db, 'historial');
        const q = query(historyCollection, where('id_activo', '==', equipoId), orderBy('fecha', 'desc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fecha: toISOStringOrNull(data.fecha),
            };
        });
    } catch (error) {
        console.error(`Error fetching history for item ${equipoId}:`, error);
        return [];
    }
}


'use server';

import { db } from '@/lib/firebase';
import { ActaDataSchema, type ActaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, where, writeBatch, deleteDoc, limit, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { getInventarioEquipos, updateInventarioEquipo, findInventarioBySerial } from './inventory';
import { scheduleNextMaintenance } from './maintenance-schedule';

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


export async function saveActa(data: ActaData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = ActaDataSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'actasConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newActaId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = `ACTA-${String(nextConsecutivoValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const actaPayload = {
        ...validation.data,
        serials: (validation.data.equipos
          ?.map(eq => eq.serial?.trim())
          .filter((s): s is string => !!s && s.length > 0) || [])
          .map(s => s.toLowerCase()),
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
        fechaMantenimiento: validation.data.fechaMantenimiento ? Timestamp.fromDate(new Date(validation.data.fechaMantenimiento)) : null,
      };
      
      const newActaRef = doc(collection(db, 'actas'));
      transaction.set(newActaRef, actaPayload);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newActaRef.id;
    });

    if (validation.data.equipos && validation.data.equipos.length > 0) {
      const allInventory = await getInventarioEquipos();
      const inventorySerials = new Map(allInventory.map(item => [item.serial?.toLowerCase(), item.id]));
      const batch = writeBatch(db);
      
      const mainDeviceTypes = ["PORTATIL", "ESCRITORIO", "TODO EN UNO"];

      for (const equipo of validation.data.equipos) {
        const serial = equipo.serial?.trim().toLowerCase();
        if (!serial) continue;
        
        const isMainDevice = mainDeviceTypes.includes(equipo.tipo.toUpperCase());
        const existingInventoryId = inventorySerials.get(serial);

        // If it's a main device, either update it or create it if it doesn't exist
        if (isMainDevice) {
            const updatePayload: any = {
                usuarioAsignado: validation.data.nombreUsuario,
                cedula: validation.data.cedula,
                regional: validation.data.sede,
            };

            if (validation.data.status === 'Finalizado') {
                updatePayload.ultimoLogin = validation.data.fechaMantenimiento ? new Date(validation.data.fechaMantenimiento).toISOString() : new Date().toISOString();
                updatePayload.ultimoEscaneo = validation.data.fechaMantenimiento ? new Date(validation.data.fechaMantenimiento).toISOString() : new Date().toISOString();
            }

            if (existingInventoryId) {
                // Update existing inventory item
                const inventoryRef = doc(db, 'inventario', existingInventoryId);
                batch.update(inventoryRef, updatePayload);
            } else {
                // Create new inventory item as it doesn't exist
                 const newInventoryItemRef = doc(collection(db, 'inventario'));
                 const newItemPayload = {
                    ...updatePayload,
                    tipo: equipo.tipo,
                    marca: 'Desconocido',
                    modelo: equipo.modelo || 'Desconocido',
                    serial: equipo.serial,
                    placa: equipo.placa || '',
                    nombreEquipo: `${equipo.tipo} - ${equipo.serial}`,
                    estado: 'Activo',
                    createdAt: Timestamp.now(),
                    fechaCompra: new Date(),
                 };
                 batch.set(newInventoryItemRef, newItemPayload);
            }

            // Schedule next maintenance only for the primary device in the acta
            const maintenanceDate = validation.data.fechaMantenimiento ? new Date(validation.data.fechaMantenimiento as string) : new Date();
            await scheduleNextMaintenance(
                validation.data.cargo || 'N/A',
                maintenanceDate,
                validation.data.sede || 'No especificado'
            );
        }
      }
      await batch.commit();
      revalidatePath('/inventario');
    }

    revalidatePath('/actas');
    revalidatePath(`/actas/${newActaId}`);
    return { id: newActaId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving acta with transaction: ", error);
    return { error: `Failed to save acta. Details: ${error.message}` };
  }
}

export async function updateActa(id: string, data: Partial<ActaData>): Promise<{ success: boolean; error?: string; issues?: ZodIssue[] }> {
    const validation = ActaDataSchema.safeParse(data);
    if (!validation.success) {
      return { success: false, error: "Validation failed", issues: validation.error.issues };
    }
  
    const docRef = doc(db, 'actas', id);
  
    try {
        const payloadToUpdate = {
            ...validation.data,
            serials: (validation.data.equipos
              ?.map(eq => eq.serial?.trim())
              .filter((s): s is string => !!s && s.length > 0) || [])
              .map(s => s.toLowerCase()),
            fechaMantenimiento: validation.data.fechaMantenimiento ? Timestamp.fromDate(new Date(validation.data.fechaMantenimiento)) : null,
        };
        // Remove consecutivo and fechaCreacion from update payload to prevent overriding
        delete (payloadToUpdate as any).consecutivo;
        delete (payloadToUpdate as any).fechaCreacion;

      await updateDoc(docRef, payloadToUpdate as any);

      if (validation.data.status === 'Finalizado' && validation.data.equipos) {
          const allInventory = await getInventarioEquipos();
          const inventorySerials = new Map(allInventory.map(item => [item.serial?.toLowerCase(), item.id]));
          const batch = writeBatch(db);
          const mainDeviceTypes = ["PORTATIL", "ESCRITORIO", "TODO EN UNO"];

          for (const equipo of validation.data.equipos) {
              const serial = equipo.serial?.trim().toLowerCase();
              if (serial && mainDeviceTypes.includes(equipo.tipo.toUpperCase())) {
                  const existingInventoryId = inventorySerials.get(serial);
                  if (existingInventoryId) {
                      const inventoryRef = doc(db, 'inventario', existingInventoryId);
                      const updatePayload = {
                          ultimoLogin: validation.data.fechaMantenimiento ? new Date(validation.data.fechaMantenimiento).toISOString() : new Date().toISOString(),
                          ultimoEscaneo: validation.data.fechaMantenimiento ? new Date(validation.data.fechaMantenimiento).toISOString() : new Date().toISOString(),
                          usuarioAsignado: validation.data.nombreUsuario,
                      };
                      batch.update(inventoryRef, updatePayload);
                  }
              }
          }
          await batch.commit();
          revalidatePath('/inventario');
      }
  
      revalidatePath('/actas/historial');
      revalidatePath(`/actas/${id}`);
  
      return { success: true };
    } catch (error: any) {
      console.error("Error updating acta:", error);
      return { success: false, error: `Failed to update acta. Details: ${error.message}` };
    }
}


export async function getActas(userName?: string | null): Promise<(ActaData & { id: string })[]> {
  try {
    const actasCollection = collection(db, 'actas');
    
    let q;
    if (userName) {
      // If a user name is provided, filter by that user.
      q = query(actasCollection, where('firmaEntregaNombre', '==', userName), orderBy('fechaCreacion', 'desc'));
    } else {
      // Otherwise, fetch all actas.
      q = query(actasCollection, orderBy('fechaCreacion', 'desc'));
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: toISOStringOrNull(data.fechaCreacion),
        fechaMantenimiento: toISOStringOrNull(data.fechaMantenimiento),
      } as unknown as ActaData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching actas: ", error);
    return [];
  }
}


export async function getActa(id: string): Promise<(ActaData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'actas', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      // Ensure all date-like fields are returned as serializable ISO strings
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: toISOStringOrNull(data.fechaCreacion),
        fechaMantenimiento: toISOStringOrNull(data.fechaMantenimiento),
      } as unknown as ActaData & { id: string };
    } else {
        // Fallback to query by consecutivo if not found by ID
        const q = query(collection(db, 'actas'), where('consecutivo', '==', id), limit(1));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            const docSnapFallback = querySnapshot.docs[0];
            const data = docSnapFallback.data();
            return {
                id: docSnapFallback.id,
                ...data,
                fechaCreacion: toISOStringOrNull(data.fechaCreacion),
                fechaMantenimiento: toISOStringOrNull(data.fechaMantenimiento),
            } as unknown as ActaData & { id: string };
        }
    }
    
    return null;
  } catch (error) {
    console.error("Error fetching acta: ", error);
    return null;
  }
}

export async function findLatestActaBySerial(serial: string): Promise<(ActaData & { id: string }) | null> {
  if (!serial || serial.trim() === '') {
    return null;
  }
  try {
    const actasCollection = collection(db, 'actas');
    const q = query(
      actasCollection,
      where('serials', 'array-contains', serial.trim().toLowerCase())
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    const actas = querySnapshot.docs
      .map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          fechaCreacion: toISOStringOrNull(data.fechaCreacion),
          fechaMantenimiento: toISOStringOrNull(data.fechaMantenimiento),
        } as unknown as ActaData & { id: string };
      })
      .sort((a, b) => new Date(b.fechaCreacion as string).getTime() - new Date(a.fechaCreacion as string).getTime());
    
    return actas[0];

  } catch (error) {
    console.error("Error fetching acta by serial: ", error);
    return null;
  }
}

export async function findLatestActaByCedula(cedula: string): Promise<(ActaData & { id: string }) | null> {
  if (!cedula || cedula.trim() === '') {
    return null;
  }
  try {
    const actasCollection = collection(db, 'actas');
    const q = query(
      actasCollection,
      where('cedula', '==', cedula.trim())
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    const actas = querySnapshot.docs
      .map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          fechaCreacion: toISOStringOrNull(data.fechaCreacion),
          fechaMantenimiento: toISOStringOrNull(data.fechaMantenimiento),
        } as unknown as ActaData & { id: string };
      })
      .sort((a, b) => new Date(b.fechaCreacion as string).getTime() - new Date(a.fechaCreacion as string).getTime());
    
    return actas[0];

  } catch (error) {
    console.error("Error fetching acta by cedula: ", error);
    return null;
  }
}

export async function findActas(searchTerm: string): Promise<(ActaData & { id: string })[]> {
    if (!searchTerm || searchTerm.trim() === '') {
        return [];
    }
    
    const trimmedSearchTerm = searchTerm.trim();
    const lowercasedSearchTerm = trimmedSearchTerm.toLowerCase();

    try {
        const actasCollection = collection(db, 'actas');

        // Create individual queries for exact matches on indexed fields
        const consecutivoQuery = query(actasCollection, where('consecutivo', '==', trimmedSearchTerm.toUpperCase()));
        const cedulaQuery = query(actasCollection, where('cedula', '==', trimmedSearchTerm));
        const serialQuery = query(actasCollection, where('serials', 'array-contains', lowercasedSearchTerm));
        
        // This query is broad and might be slow or inefficient on large datasets without proper indexing.
        // Firestore does not support case-insensitive queries or partial string matches ('LIKE') natively.
        // This approach fetches ALL documents if specific queries fail, which is not scalable.
        const nombreUsuarioQuery = query(actasCollection, where('nombreUsuario', '>=', trimmedSearchTerm), where('nombreUsuario', '<=', trimmedSearchTerm + '\uf8ff'));


        // Fetch all queries in parallel
        const [consecutivoSnapshot, cedulaSnapshot, serialSnapshot, nombreUsuarioSnapshot] = await Promise.all([
            getDocs(consecutivoQuery),
            getDocs(cedulaQuery),
            getDocs(serialQuery),
            getDocs(nombreUsuarioQuery),
        ]);

        const resultsMap = new Map<string, ActaData & { id: string }>();

        // Helper to process snapshots and add unique results to the map
        const processSnapshot = (snapshot: any) => {
            snapshot.docs.forEach((doc: any) => {
                if (!resultsMap.has(doc.id)) {
                    const data = doc.data();
                    resultsMap.set(doc.id, {
                        id: doc.id,
                        ...data,
                        fechaCreacion: toISOStringOrNull(data.fechaCreacion),
                        fechaMantenimiento: toISOStringOrNull(data.fechaMantenimiento),
                    } as unknown as ActaData & { id: string });
                }
            });
        };

        processSnapshot(consecutivoSnapshot);
        processSnapshot(cedulaSnapshot);
        processSnapshot(serialSnapshot);
        processSnapshot(nombreUsuarioSnapshot);
        
        const allActas = Array.from(resultsMap.values());
        
        allActas.sort((a, b) => {
            const dateA = a.fechaCreacion ? new Date(a.fechaCreacion).getTime() : 0;
            const dateB = b.fechaCreacion ? new Date(b.fechaCreacion).getTime() : 0;
            return dateB - dateA;
        });
        
        return allActas;

    } catch (error) {
        console.error("Error finding actas:", error);
        return [];
    }
}

export async function deleteAllActas(): Promise<{ success: boolean; deletedCount?: number; error?: string }> {
  try {
    const actasCollection = collection(db, 'actas');
    const querySnapshot = await getDocs(actasCollection);
    const batch = writeBatch(db);
    querySnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    await batch.commit();
    revalidatePath('/actas');
    return { success: true, deletedCount: querySnapshot.size };
  } catch (error: any) {
    console.error("Error deleting all actas:", error);
    return { success: false, error: "Failed to delete all maintenance acts." };
  }
}


'use server';

import { db } from '@/lib/firebase';
import { ActaDataSchema, type ActaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, where, writeBatch, deleteDoc, limit, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { getInventarioEquipos, updateInventarioEquipo, findInventarioByIdentifier } from './inventory';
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

    revalidatePath('/actas/historial');
    revalidatePath(`/actas/${newActaId}`);
    return { id: newActaId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving acta with transaction: ", error);
    return { error: `Failed to save acta. Details: ${error.message}` };
  }
}

export async function updateActa(id: string, data: Partial<ActaData>): Promise<{ success: boolean; id: string; error?: string; issues?: ZodIssue[] }> {
    const validation = ActaDataSchema.partial().safeParse(data);
    if (!validation.success) {
      return { success: false, id, error: "Validation failed", issues: validation.error.issues };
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
  
      return { success: true, id };
    } catch (error: any) {
      console.error("Error updating acta:", error);
      return { success: false, id, error: `Failed to update acta. Details: ${error.message}` };
    }
}


export async function getActas(userName?: string | null): Promise<(ActaData & { id: string })[]> {
  try {
    const actasCollection = collection(db, 'actas');
    const q = query(actasCollection); // No orderBy
    const querySnapshot = await getDocs(q);
    
    let data = querySnapshot.docs.map(doc => {
      const docData = doc.data();
      return {
        id: doc.id,
        ...docData,
        fechaCreacion: toISOStringOrNull(docData.fechaCreacion),
        fechaMantenimiento: toISOStringOrNull(docData.fechaMantenimiento),
      } as unknown as ActaData & { id: string };
    });

    if (userName) {
      data = data.filter(acta => acta.firmaEntregaNombre === userName);
    }
    
    data.sort((a, b) => (new Date(b.fechaCreacion as string).getTime() || 0) - (new Date(a.fechaCreacion as string).getTime() || 0));

    return data;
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
        const querySnapshot = await getDocs(collection(db, 'actas'));
        const docFound = querySnapshot.docs.find(doc => doc.data().consecutivo === id);
        if (docFound) {
            const data = docFound.data();
            return {
                id: docFound.id,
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

export async function findLatestActaByCedula(cedula: string): Promise<(ActaData & { id: string }) | null> {
  if (!cedula || cedula.trim() === '') {
    return null;
  }
  try {
    const querySnapshot = await getDocs(collection(db, 'actas'));
    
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
      .filter(acta => acta.cedula === cedula.trim())
      .sort((a, b) => new Date(b.fechaCreacion as string).getTime() - new Date(a.fechaCreacion as string).getTime());
    
    return actas.length > 0 ? actas[0] : null;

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
        const querySnapshot = await getDocs(collection(db, 'actas'));
        const allActas = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fechaCreacion: toISOStringOrNull(data.fechaCreacion),
                fechaMantenimiento: toISOStringOrNull(data.fechaMantenimiento),
            } as unknown as ActaData & { id: string };
        });

        const results = allActas.filter(acta => 
            acta.consecutivo?.toUpperCase() === trimmedSearchTerm.toUpperCase() ||
            acta.cedula === trimmedSearchTerm ||
            (acta.serials || []).includes(lowercasedSearchTerm) ||
            acta.nombreUsuario?.toLowerCase().includes(lowercasedSearchTerm)
        );

        results.sort((a, b) => {
            const dateA = a.fechaCreacion ? new Date(a.fechaCreacion).getTime() : 0;
            const dateB = b.fechaCreacion ? new Date(b.fechaCreacion).getTime() : 0;
            return dateB - dateA;
        });
        
        return results;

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
    revalidatePath('/actas/historial');
    return { success: true, deletedCount: querySnapshot.size };
  } catch (error: any) {
    console.error("Error deleting all actas:", error);
    return { success: false, error: "Failed to delete all maintenance acts." };
  }
}

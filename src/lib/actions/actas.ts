
'use server';

import { db } from '@/lib/firebase';
import { ActaDataSchema, type ActaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, where, writeBatch, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { getInventarioEquipos } from './inventory';
import { scheduleNextMaintenance } from './maintenance-schedule';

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
      const inventorySerials = new Set(allInventory.map(item => item.serial?.toLowerCase()));
      const batch = writeBatch(db);

      for (const equipo of validation.data.equipos) {
        const serial = equipo.serial?.trim().toLowerCase();
        if (serial && !inventorySerials.has(serial)) {
          console.log(`Equipment with serial ${serial} not found in inventory. Adding it.`);
          const newInventoryItemRef = doc(collection(db, 'inventario'));
          const newItemPayload = {
              tipo: equipo.tipo,
              marca: 'Desconocido',
              modelo: equipo.modelo || 'Desconocido',
              serial: equipo.serial,
              placa: equipo.placa || '',
              nombreEquipo: `${equipo.tipo} - ${equipo.serial}`,
              usuarioAsignado: validation.data.nombreUsuario || 'No asignado',
              cedula: validation.data.cedula || '',
              regional: validation.data.sede || 'No especificada',
              ubicacion: validation.data.sede || 'No especificada',
              area: validation.data.cargo || '',
              estado: 'Activo',
              createdAt: Timestamp.now(),
              fechaCompra: new Date(),
          };
          batch.set(newInventoryItemRef, newItemPayload);
        }

        const maintenanceDate = validation.data.fechaMantenimiento ? new Date(validation.data.fechaMantenimiento as string) : new Date();
        await scheduleNextMaintenance(
            `Mantenimiento para ${equipo.tipo} - ${equipo.serial}`,
            maintenanceDate,
            validation.data.sede || 'No especificado'
        );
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

export async function getActas(): Promise<(ActaData & { id: string })[]> {
  try {
    const actasCollection = collection(db, 'actas');
    const q = query(actasCollection, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate().toISOString() : new Date().toISOString(),
        fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento).toISOString() : null,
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
      // Ensure dates are converted to ISO strings for serialization
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate().toISOString() : null,
        fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento).toISOString() : null,
      } as unknown as ActaData & { id: string };
    } else {
      return null;
    }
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
          fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate() : null,
          fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento) : null,
        } as ActaData & { id: string };
      })
      .sort((a, b) => (b.fechaCreacion?.getTime() ?? 0) - (a.fechaCreacion?.getTime() ?? 0));
    
    return actas[0];

  } catch (error) {
    console.error("Error fetching acta by serial: ", error);
    return null;
  }
}

export async function findActas(searchTerm: string): Promise<(ActaData & { id: string })[]> {
    if (!searchTerm || searchTerm.trim() === '') {
        return [];
    }
    
    const trimmedSearchTerm = searchTerm.trim();
    const lowercasedSearchTerm = trimmedSearchTerm.toLowerCase();

    const resultsMap = new Map<string, ActaData & { id: string }>();

    try {
        const actasCollection = collection(db, 'actas');
        const consecutivoQuery = query(actasCollection, where('consecutivo', '==', trimmedSearchTerm.toUpperCase()));
        const cedulaQuery = query(actasCollection, where('cedula', '==', trimmedSearchTerm));
        const serialQuery = query(actasCollection, where('serials', 'array-contains', lowercasedSearchTerm));

        const [consecutivoSnapshot, cedulaSnapshot, serialSnapshot] = await Promise.all([
            getDocs(consecutivoQuery),
            getDocs(cedulaQuery),
            getDocs(serialQuery),
        ]);

        const processSnapshot = (snapshot: any) => {
            snapshot.docs.forEach((doc: any) => {
                if (!resultsMap.has(doc.id)) {
                    const data = doc.data();
                    resultsMap.set(doc.id, {
                        id: doc.id,
                        ...data,
                        fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate() : null,
                        fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento) : null,
                    } as ActaData & { id: string });
                }
            });
        };

        processSnapshot(consecutivoSnapshot);
        processSnapshot(cedulaSnapshot);
        processSnapshot(serialSnapshot);

    } catch (error) {
        console.error("Error finding in actas:", error);
    }
    
    const allResults = Array.from(resultsMap.values());
    allResults.sort((a, b) => (b.fechaCreacion?.getTime() ?? 0) - (a.fechaCreacion?.getTime() ?? 0));
    
    return allResults;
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

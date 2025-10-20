
'use server';

import { db, auth } from '@/lib/firebase';
import { ActaDataSchema, type ActaData, type InventarioEquipoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, where, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { getInventarioEquipos } from './inventory';

/**
 * Saves a new maintenance act to Firestore.
 * This function handles the creation of a new maintenance record, including generating a unique consecutive number
 * in a transaction to ensure atomicity and prevent race conditions.
 * It also checks if the equipment exists in the inventory and adds it if it doesn't.
 * @param {ActaData} data - The maintenance act data to be saved. Must conform to ActaDataSchema.
 * @returns {Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }>} An object containing the ID and a placeholder for the new act's consecutive number, or an error message.
 */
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

    // After saving the acta, check and add equipment to inventory if needed.
    // This is done outside the main transaction to avoid contention and because it's a secondary, non-critical operation.
    if (validation.data.equipos && validation.data.equipos.length > 0) {
      const allInventory = await getInventarioEquipos();
      const inventorySerials = new Set(allInventory.map(item => item.serial?.toLowerCase()));
      const batch = writeBatch(db);

      validation.data.equipos.forEach(equipo => {
        const serial = equipo.serial?.trim().toLowerCase();
        if (serial && !inventorySerials.has(serial)) {
          console.log(`Equipment with serial ${serial} not found in inventory. Adding it.`);
          const newInventoryItemRef = doc(collection(db, 'inventario'));
          const newItemPayload = {
              tipo: equipo.tipo,
              marca: 'Desconocido', // Default value
              modelo: equipo.modelo || 'Desconocido',
              serial: equipo.serial,
              placa: equipo.placa || '',
              nombreEquipo: `${equipo.tipo} - ${equipo.serial}`,
              usuarioAsignado: validation.data.nombreUsuario || 'No asignado',
              cedula: validation.data.cedula || '',
              regional: validation.data.sede || 'No especificada',
              ubicacion: validation.data.sede || 'No especificada',
              area: validation.data.cargo || '',
              estado: 'Activo', // Default status
              createdAt: Timestamp.now(),
          };
          batch.set(newInventoryItemRef, newItemPayload);
        }
      });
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

/**
 * Retrieves all maintenance acts from Firestore, sorted by creation date.
 * @returns {Promise<(ActaData & { id: string })[]>} A promise that resolves to an array of maintenance acts.
 */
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
        fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate() : new Date(),
        fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento) : null,
      } as ActaData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching actas: ", error);
    return [];
  }
}

/**
 * Retrieves a single maintenance act from Firestore by its ID.
 * @param {string} id - The ID of the maintenance act to retrieve.
 * @returns {Promise<(ActaData & { id: string }) | null>} A promise that resolves to the maintenance act data or null if not found.
 */
export async function getActa(id: string): Promise<(ActaData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'actas', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate() : null,
        fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento) : null,
      } as ActaData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching acta: ", error);
    return null;
  }
}

/**
 * Finds the most recent maintenance act associated with a specific equipment serial number.
 * @param {string} serial - The serial number to search for.
 * @returns {Promise<(ActaData & { id: string }) | null>} A promise that resolves to the latest maintenance act for the given serial, or null if none is found.
 */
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

/**
 * Finds maintenance acts by searching for a consecutive number, user ID card, or equipment serial number.
 * It also searches the inventory for matching equipment or users.
 * @param {string} searchTerm - The term to search for.
 * @returns {Promise<(ActaData & { id: string })[]>} A promise that resolves to an array of matching maintenance acts or inventory data formatted as acts.
 */
export async function findActas(searchTerm: string): Promise<(ActaData & { id: string })[]> {
    if (!searchTerm || searchTerm.trim() === '') {
        return [];
    }
    
    const trimmedSearchTerm = searchTerm.trim();
    const lowercasedSearchTerm = trimmedSearchTerm.toLowerCase();
    
    const resultsMap = new Map<string, ActaData & { id: string }>();

    // 1. Search in Actas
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

        const processActaSnapshot = (snapshot: any) => {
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

        processActaSnapshot(consecutivoSnapshot);
        processActaSnapshot(cedulaSnapshot);
        processActaSnapshot(serialSnapshot);

    } catch (error) {
        console.error("Error finding in actas:", error);
    }
    
    // 2. Search in Inventory
    try {
        const inventoryCollection = collection(db, 'inventario');
        const invSerialQuery = query(inventoryCollection, where('serial', '==', trimmedSearchTerm));
        const invCedulaQuery = query(inventoryCollection, where('cedula', '==', trimmedSearchTerm));

        const [invSerialSnapshot, invCedulaSnapshot] = await Promise.all([
            getDocs(invSerialQuery),
            getDocs(invCedulaQuery),
        ]);
        
        const processInventorySnapshot = (snapshot: any) => {
            snapshot.docs.forEach((doc: any) => {
                const data = doc.data() as InventarioEquipoData;
                // Use inventory ID as Acta ID to make it selectable
                const actaLikeData: ActaData & { id: string } = {
                    id: doc.id,
                    nombreUsuario: data.usuarioAsignado,
                    cedula: data.cedula,
                    cargo: data.area, // Mapping 'area' from inventory to 'cargo' in acta
                    sede: data.ubicacion,
                    equipos: [{
                        tipo: data.tipo as any,
                        modelo: data.modelo || '',
                        serial: data.serial || '',
                        placa: data.placa || '',
                    }],
                    // Default other acta fields
                    semestre: '',
                    nivel: '',
                    piso: '',
                    tel: '',
                    componentes: {},
                    hardwareSoftwareTasks: {},
                    conectividadTasks: {},
                    capacitacionTasks: {},
                    evidenciasTasks: {},
                };
                if (!resultsMap.has(actaLikeData.id)) {
                    resultsMap.set(actaLikeData.id, actaLikeData);
                }
            });
        };

        processInventorySnapshot(invSerialSnapshot);
        processInventorySnapshot(invCedulaSnapshot);

    } catch (error) {
        console.error("Error finding in inventory:", error);
    }

    const allResults = Array.from(resultsMap.values());
    allResults.sort((a, b) => (b.fechaCreacion?.getTime() ?? 0) - (a.fechaCreacion?.getTime() ?? 0));
    
    return allResults;
}

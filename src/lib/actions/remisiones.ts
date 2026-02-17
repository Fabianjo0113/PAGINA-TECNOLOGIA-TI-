
'use server';

import { db } from '@/lib/firebase';
import { RemisionDataSchema, type RemisionData, type InventarioEquipoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, deleteDoc, where, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

/**
 * Saves a new remission guide to Firestore.
 * @param {RemisionData} data - The remission data to save.
 * @returns {Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }>} An object with the new remission's ID, or an error.
 */
export async function saveRemision(data: RemisionData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = RemisionDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for Remision:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'remisionesConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newRemisionId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = `REM-${String(nextConsecutivoValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const remisionPayload = {
        ...validation.data,
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
        fechaSolicitud: validation.data.fechaSolicitud ? Timestamp.fromDate(new Date(validation.data.fechaSolicitud)) : Timestamp.now(),
      };

      const newRemisionRef = doc(collection(db, 'remisiones'));
      transaction.set(newRemisionRef, remisionPayload);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      // Update inventory items state to "En Tránsito"
      for (const item of validation.data.elementos) {
          if (item.inventarioId) {
              const inventarioDocRef = doc(db, 'inventario', item.inventarioId);
              transaction.update(inventarioDocRef, { estado: 'En Tránsito' });
          }
      }

      return newRemisionRef.id;
    });

    revalidatePath('/remisiones/historial');
    revalidatePath(`/remisiones/${newRemisionId}`);
    return { id: newRemisionId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving remision with transaction: ", error);
    return { error: `Failed to save remision. Details: ${error.message}` };
  }
}

/**
 * Retrieves all remission guides from Firestore, sorted by creation date.
 * @returns {Promise<(RemisionData & { id: string })[]>} A promise that resolves to an array of remissions.
 */
export async function getRemisiones(
    filter?: { userId: string; userRoles: string[], userName: string }
): Promise<(RemisionData & { id: string })[]> {
  try {
    const remisionesCollection = collection(db, 'remisiones');
    let q;

    const isAdmin = filter?.userRoles.includes('admin');
    
    if (filter && !isAdmin) {
        // Regular user sees only remissions where they are the sender
        q = query(remisionesCollection, where('entregaNombre', '==', filter.userName));
    } else {
        // Admin sees all
        q = query(remisionesCollection);
    }

    const querySnapshot = await getDocs(q);
    const data = querySnapshot.docs.map(doc => {
      const docData = doc.data();
      return {
        id: doc.id,
        ...docData,
        fechaCreacion: (docData.fechaCreacion as Timestamp)?.toDate(),
        fechaSolicitud: (docData.fechaSolicitud as Timestamp)?.toDate(),
      } as RemisionData & { id: string };
    });

    // Sort in code
    data.sort((a, b) => new Date(b.fechaCreacion as Date).getTime() - new Date(a.fechaCreacion as Date).getTime());
    return data;
    
  } catch (error) {
    console.error("Error fetching remisiones: ", error);
    return [];
  }
}

/**
 * Retrieves a single remission guide by its ID.
 * @param {string} id - The ID of the remission to retrieve.
 * @returns {Promise<(RemisionData & { id: string }) | null>} A promise that resolves to the remission data or null if not found.
 */
export async function getRemision(id: string): Promise<(RemisionData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'remisiones', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        fechaSolicitud: (data.fechaSolicitud as Timestamp)?.toDate(),
      } as RemisionData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching remision: ", error);
    return null;
  }
}

/**
 * Updates an existing remission guide in Firestore.
 * @param {string} id - The ID of the remission to update.
 * @param {Partial<RemisionData>} data - The partial data to update.
 * @returns {Promise<{ success: boolean; error?: string }>} An object indicating success or failure.
 */
export async function updateRemision(id: string, data: Partial<RemisionData>): Promise<{ success: boolean; error?: string }> {
  if (!id) {
    return { success: false, error: 'Remission ID is required.' };
  }
  const docRef = doc(db, 'remisiones', id);
  try {
      // If we are marking as "Recibido", update the inventory items
      if (data.estado === 'Recibido') {
          const remisionSnap = await getDoc(docRef);
          if (!remisionSnap.exists()) {
              return { success: false, error: "La remisión no existe." };
          }
          const remisionData = remisionSnap.data() as RemisionData;
          
          if (remisionData.elementos && remisionData.elementos.length > 0) {
              const batch = writeBatch(db);
              
              for (const item of remisionData.elementos) {
                  if (item.inventarioId) {
                      const inventarioDocRef = doc(db, 'inventario', item.inventarioId);
                      const inventarioSnap = await getDoc(inventarioDocRef);
                      
                      if (inventarioSnap.exists()) {
                          const oldInventarioData = inventarioSnap.data() as InventarioEquipoData;
                          const newUbicacion = remisionData.destino;
                          const newEstado = 'En Bodega';

                          batch.update(inventarioDocRef, { 
                              ubicacion: newUbicacion,
                              estado: newEstado,
                          });
                          
                          const historyRef = doc(collection(db, "historial"));
                          const historyEntry = {
                              id_activo: item.inventarioId,
                              fecha: Timestamp.now(),
                              tipo_evento: "REUBICACIÓN",
                              descripcion: `🚚 Activo recibido en ${newUbicacion} desde ${remisionData.origen} (Remisión: ${remisionData.consecutivo}).`,
                              usuario_cambio: data.recibeNombre || "Sistema",
                              cambios: {
                                  ubicacion: { from: oldInventarioData.ubicacion, to: newUbicacion },
                                  estado: { from: oldInventarioData.estado, to: newEstado }
                              }
                          };
                          batch.set(historyRef, historyEntry);
                      }
                  }
              }
              await batch.commit();
          }
      }

      await updateDoc(docRef, data);
      revalidatePath(`/remisiones/historial`);
      revalidatePath(`/remisiones/gestion`);
      revalidatePath(`/remisiones/${id}`);
      return { success: true };
  } catch (error: any) {
      console.error("Error updating remision:", error);
      return { success: false, error: error.message };
  }
}

export async function deleteRemision(id: string): Promise<{ success: boolean, error?: string }> {
    if (!id) {
        return { success: false, error: "ID de remisión no proporcionado." };
    }
    try {
        const docRef = doc(db, "remisiones", id);
        await deleteDoc(docRef);
        revalidatePath('/remisiones/historial');
        revalidatePath('/remisiones/gestion');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting remision:", error);
        return { success: false, error: error.message };
    }
}


'use server';

import { db } from '@/lib/firebase';
import { EntregaRetiroActaDataSchema, type EntregaRetiroActaData, type InventarioEquipoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { findInventarioByIdentifier, updateInventarioEquipo } from './inventory';
import { toISOStringOrNull } from './utils';

/**
 * Saves a new delivery/pickup act to Firestore.
 * Generates a unique consecutive number for the act within a transaction to ensure atomicity.
 * It also checks if the equipment exists in the inventory and adds it if it doesn't.
 * @param {EntregaRetiroActaData} data - The delivery/pickup act data to save.
 * @returns {Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }>} An object with the new act's ID and consecutive number, or an error.
 */
export async function saveEntregaRetiroActa(data: EntregaRetiroActaData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = EntregaRetiroActaDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for EntregaRetiroActa:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'actasEntregaRetiroConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newActaId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = `AER-${String(nextConsecutivoValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const { firmas, ...restOfData } = validation.data;
      const actaPayload = {
        ...restOfData,
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
        firmas: {
          ...firmas,
          fechaEntrega: firmas?.fechaEntrega ? Timestamp.fromDate(new Date(firmas.fechaEntrega)) : null,
          fechaFirma: firmas?.fechaFirma ? Timestamp.fromDate(new Date(firmas.fechaFirma)) : null,
        }
      };

      const { id: schemaId, ...payloadToSave } = actaPayload as any;

      const newActaRef = doc(collection(db, 'actasEntregaRetiro'));
      transaction.set(newActaRef, payloadToSave);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newActaRef.id;
    });

    // Automatically update inventory based on the act type
    const equipoPrincipal = validation.data.equipo?.portatil;
    const identifier = equipoPrincipal?.sn?.trim() || equipoPrincipal?.placa?.trim();

    if (identifier) {
        const existingItem = await findInventarioByIdentifier(identifier);
        const tipoActa = validation.data.tipo;

        if (tipoActa === 'ENTREGA') {
            const payload: Partial<InventarioEquipoData> = {
                usuarioAsignado: validation.data.usuario?.nombre,
                cedula: validation.data.usuario?.cc,
                ubicacion: validation.data.ubicacion?.sede,
                regional: validation.data.ubicacion?.regional,
                area: validation.data.ubicacion?.area,
                estado: 'ASIGNADO',
            };

            if (existingItem) {
                // Update existing item
                await updateInventarioEquipo(existingItem.id, payload, 'system', `Asignado a usuario por Acta de Entrega ${consecutivoFormattedForToast}`);
            } else {
                // Create new item if it doesn't exist
                const newItemData: InventarioEquipoData = {
                    ...payload,
                    tipo: validation.data.equipo?.nombreEquipo || 'Equipo Portatil',
                    marca: equipoPrincipal?.marca || 'Desconocido',
                    modelo: equipoPrincipal?.modelo || 'Desconocido',
                    serial: equipoPrincipal?.sn || '',
                    placa: equipoPrincipal?.placa || '',
                    nombreEquipo: `${equipoPrincipal?.marca || 'Equipo'} ${equipoPrincipal?.modelo || ''}`.trim(),
                    createdAt: new Date(),
                } as InventarioEquipoData;
                
                await addDoc(collection(db, 'inventario'), { ...newItemData, createdAt: Timestamp.now() });
            }
        } else if (tipoActa === 'RETIRO') {
            if (existingItem) {
                const payload: Partial<InventarioEquipoData> = {
                    usuarioAsignado: "BODEGA TI",
                    cedula: '',
                    estado: 'EN BODEGA',
                };
                await updateInventarioEquipo(existingItem.id, payload, 'system', `Retirado a bodega por Acta de Retiro ${consecutivoFormattedForToast}`);
            }
        }
    }


    revalidatePath('/'); 
    revalidatePath('/actas/entrega-retiro');
    revalidatePath('/inventario');
    revalidatePath(`/actas/entrega-retiro/${newActaId}`);
    return { id: newActaId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving Entrega/Retiro acta with transaction: ", error);
    return { error: `Failed to save Entrega/Retiro acta. Details: ${error.message}` };
  }
}

export async function getEntregaRetiroActas(): Promise<(EntregaRetiroActaData & { id: string })[]> {
  try {
    const actasCollection = collection(db, 'actasEntregaRetiro');
    const q = query(actasCollection); // No orderBy
    const querySnapshot = await getDocs(q);
    const data = querySnapshot.docs.map(doc => {
      const docData = doc.data();
      return {
        id: doc.id,
        ...docData,
        fechaCreacion: toISOStringOrNull(docData.fechaCreacion),
        firmas: {
            ...docData.firmas,
            fechaEntrega: toISOStringOrNull(docData.firmas?.fechaEntrega),
            fechaFirma: toISOStringOrNull(docData.firmas?.fechaFirma),
        }
      } as EntregaRetiroActaData & { id: string };
    });

    // Sort in code
    data.sort((a, b) => (new Date(b.fechaCreacion as string).getTime() || 0) - (new Date(a.fechaCreacion as string).getTime() || 0));
    return data;
  } catch (error) {
    console.error("Error fetching Entrega/Retiro actas: ", error);
    return [];
  }
}

export async function getEntregaRetiroActa(id: string): Promise<(EntregaRetiroActaData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'actasEntregaRetiro', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: toISOStringOrNull(data.fechaCreacion),
        firmas: {
            ...data.firmas,
            fechaEntrega: toISOStringOrNull(data.firmas?.fechaEntrega),
            fechaFirma: toISOStringOrNull(data.firmas?.fechaFirma),
        }
      } as EntregaRetiroActaData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching Entrega/Retiro acta: ", error);
    return null;
  }
}

export async function updateEntregaRetiroActa(id: string, data: Partial<EntregaRetiroActaData>): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
  const validation = EntregaRetiroActaDataSchema.partial().safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for updating EntregaRetiroActa:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'actasEntregaRetiro', id);
  
  try {
    const payload: { [key: string]: any } = { ...validation.data };
    
    // Transform date fields in firmas before updating
    if (payload.firmas) {
        const newFirmas = { ...payload.firmas };
        if ('fechaEntrega' in newFirmas) {
            newFirmas.fechaEntrega = newFirmas.fechaEntrega ? Timestamp.fromDate(new Date(newFirmas.fechaEntrega)) : null;
        }
        if ('fechaFirma' in newFirmas) {
            newFirmas.fechaFirma = newFirmas.fechaFirma ? Timestamp.fromDate(new Date(newFirmas.fechaFirma)) : null;
        }
        payload.firmas = newFirmas;
    }

    await updateDoc(docRef, payload);

    revalidatePath('/actas/entrega-retiro');
    revalidatePath(`/actas/entrega-retiro/${id}`);
    revalidatePath(`/actas/entrega-retiro/${id}/edit`);

    return { success: true };
  } catch (error: any) {
    console.error("Error updating Entrega/Retiro acta: ", error);
    return { error: `Failed to update acta. Details: ${error.message}` };
  }
}

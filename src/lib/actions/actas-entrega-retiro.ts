
'use server';

import { db } from '@/lib/firebase';
import { EntregaRetiroActaDataSchema, type EntregaRetiroActaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, updateDoc, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { getInventarioEquipos } from './inventory';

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

      const actaPayload = {
        ...validation.data,
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
      };

      const { id: schemaId, ...payloadToSave } = actaPayload;

      const newActaRef = doc(collection(db, 'actasEntregaRetiro'));
      transaction.set(newActaRef, payloadToSave);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newActaRef.id;
    });

    if (validation.data.tipoActa === 'ENTREGA') {
        const allInventory = await getInventarioEquipos();
        const inventorySerials = new Set(allInventory.map(item => item.serial?.toLowerCase()));
        const batch = writeBatch(db);

        const devicesToCheck = [
            { ...validation.data.cpu, tipo: 'CPU' },
            { ...validation.data.monitor, tipo: 'Monitor' },
            { ...validation.data.portatil, tipo: 'Portátil' },
            { ...validation.data.impresora, tipo: 'Impresora' },
            { ...validation.data.otroDispositivo, tipo: 'Otro Dispositivo' }
        ].filter(d => d.serial || d.placa);

        devicesToCheck.forEach(equipo => {
            const serial = equipo.serial?.trim().toLowerCase();
            if (serial && !inventorySerials.has(serial)) {
                console.log(`Equipment with serial ${serial} not found in inventory. Adding it from delivery act.`);
                const newInventoryItemRef = doc(collection(db, 'inventario'));
                const newItemPayload = {
                    tipo: equipo.tipo,
                    marca: equipo.marca || 'Desconocido',
                    modelo: equipo.modelo || 'Desconocido',
                    serial: equipo.serial,
                    placa: equipo.placa || '',
                    nombreEquipo: validation.data.nombreEquipo || `${equipo.tipo} - ${equipo.serial}`,
                    usuarioAsignado: validation.data.responsable || validation.data.nombreUsuario || 'No asignado',
                    cedula: validation.data.cedulaUsuario || '',
                    regional: validation.data.sede || 'No especificada',
                    ubicacion: validation.data.ubicacion || 'No especificada',
                    area: '',
                    estado: 'Activo',
                    createdAt: Timestamp.now(),
                };
                batch.set(newInventoryItemRef, newItemPayload);
            }
        });
        await batch.commit();
        revalidatePath('/inventario');
    }

    revalidatePath('/'); 
    revalidatePath('/actas/entrega-retiro');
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
    const q = query(actasCollection, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
      } as EntregaRetiroActaData & { id: string };
    });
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
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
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
  // We use .partial() here to allow updating a subset of fields
  const validation = EntregaRetiroActaDataSchema.partial().safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for updating EntregaRetiroActa:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'actasEntregaRetiro', id);
  
  try {
    // Only send the validated data to Firestore
    await updateDoc(docRef, validation.data);

    revalidatePath('/actas/entrega-retiro');
    revalidatePath(`/actas/entrega-retiro/${id}`);
    revalidatePath(`/actas/entrega-retiro/${id}/edit`);

    return { success: true };
  } catch (error: any) {
    console.error("Error updating Entrega/Retiro acta: ", error);
    return { error: `Failed to update acta. Details: ${error.message}` };
  }
}

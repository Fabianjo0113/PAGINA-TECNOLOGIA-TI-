
'use server';

import { db } from '@/lib/firebase';
import { InformeTecnicoDataSchema, type InformeTecnicoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { toISOStringOrNull } from './utils';

/**
 * Saves a new technical report to Firestore.
 * This includes generating a unique consecutive number for the report.
 * @param {InformeTecnicoData} data - The technical report data.
 * @returns {Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }>} An object with the new report's ID and consecutive number, or an error.
 */
export async function saveInformeTecnico(data: InformeTecnicoData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = InformeTecnicoDataSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }

    const counterRef = doc(db, 'counters', 'informesTecnicosConsecutivo');
    let consecutivoFormattedForToast = 'N/A';

    try {
        const newInformeId = await runTransaction(db, async (transaction) => {
            const counterSnap = await transaction.get(counterRef);
            let nextValue = 1;
            if (counterSnap.exists()) {
                nextValue = (counterSnap.data().currentValue || 0) + 1;
            }

            const consecutivo = `INF-TEC-${String(nextValue).padStart(5, '0')}`;
            consecutivoFormattedForToast = consecutivo;

            const payload = {
                ...validation.data,
                consecutivo: consecutivo,
                fechaCreacion: Timestamp.now(),
            };

            const newInformeRef = doc(collection(db, 'informesTecnicos'));
            transaction.set(newInformeRef, payload);

            if (counterSnap.exists()) {
                transaction.update(counterRef, { currentValue: nextValue });
            } else {
                transaction.set(counterRef, { currentValue: nextValue });
            }

            return newInformeRef.id;
        });

        revalidatePath('/gestion-actas/informe-tecnico/historial');
        return { id: newInformeId, consecutivoPlaceholder: consecutivoFormattedForToast };

    } catch (error: any) {
        console.error("Error saving informe tecnico:", error);
        return { error: `Failed to save informe. Details: ${error.message}` };
    }
}

/**
 * Retrieves all technical reports from Firestore, sorted by creation date.
 * @returns {Promise<(InformeTecnicoData & { id: string })[]>} A promise that resolves to an array of technical reports.
 */
export async function getInformesTecnicos(): Promise<(InformeTecnicoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'informesTecnicos');
    const q = query(collectionRef); // No orderBy
    const querySnapshot = await getDocs(q);
    const data = querySnapshot.docs.map(doc => {
      const docData = doc.data();
      return {
        id: doc.id,
        ...docData,
        fechaInforme: toISOStringOrNull(docData.fechaInforme),
        fechaEntregaEquipo: toISOStringOrNull(docData.fechaEntregaEquipo),
        fechaHoraEvento: toISOStringOrNull(docData.fechaHoraEvento),
        fechaCreacion: toISOStringOrNull(docData.fechaCreacion),
      } as InformeTecnicoData & { id: string };
    });

    // Sort in code
    data.sort((a, b) => (new Date(b.fechaCreacion as string).getTime() || 0) - (new Date(a.fechaCreacion as string).getTime() || 0));
    return data;

  } catch (error) {
    console.error("Error fetching informes tecnicos: ", error);
    return [];
  }
}

/**
 * Retrieves a single technical report from Firestore by its ID.
 * @param {string} id - The ID of the report to retrieve.
 * @returns {Promise<(InformeTecnicoData & { id: string }) | null>} A promise that resolves to the report data or null if not found.
 */
export async function getInformeTecnico(id: string): Promise<(InformeTecnicoData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'informesTecnicos', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        fechaInforme: toISOStringOrNull(data.fechaInforme),
        fechaEntregaEquipo: toISOStringOrNull(data.fechaEntregaEquipo),
        fechaHoraEvento: toISOStringOrNull(data.fechaHoraEvento),
        fechaCreacion: toISOStringOrNull(data.fechaCreacion),
      } as InformeTecnicoData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching informe tecnico: ", error);
    return null;
  }
}

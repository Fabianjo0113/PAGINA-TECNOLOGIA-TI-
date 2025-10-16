'use server';

import { db, auth } from '@/lib/firebase';
import { ActaDataSchema, type ActaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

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
        fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate() : new Date(),
        fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento) : null,
      } as ActaData & { id: string };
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

        const resultsMap = new Map<string, ActaData & { id: string }>();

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

        const allActas = Array.from(resultsMap.values());
        
        allActas.sort((a, b) => (b.fechaCreacion?.getTime() ?? 0) - (a.fechaCreacion?.getTime() ?? 0));
        
        return allActas;

    } catch (error) {
        console.error("Error finding actas:", error);
        return [];
    }
}

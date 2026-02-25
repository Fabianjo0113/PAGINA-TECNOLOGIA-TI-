
'use server';

import { db } from '@/lib/firebase';
import { SatisfaccionMantenimientoSchema, type SatisfaccionMantenimientoData, EncuestaPreguntaSchema, type EncuestaPreguntaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, runTransaction, updateDoc, where, limit, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { toISOStringOrNull } from './utils';

export async function saveSatisfaccionMantenimiento(data: SatisfaccionMantenimientoData): Promise<{ success: boolean, id?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = SatisfaccionMantenimientoSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }

  const actaRef = doc(db, 'actas', data.actaId);
  const surveyRef = doc(collection(db, 'encuestasSatisfaccion'));

  try {
    await runTransaction(db, async (transaction) => {
      const actaDoc = await transaction.get(actaRef);
      if (!actaDoc.exists() || actaDoc.data().encuestaCompletada) {
        throw new Error("Acta no encontrada o la encuesta ya ha sido completada.");
      }

      transaction.set(surveyRef, { ...validation.data, fechaCreacion: Timestamp.now() });
      transaction.update(actaRef, { encuestaCompletada: true });
    });
    
    revalidatePath(`/encuesta/mantenimiento/${data.actaId}`);
    revalidatePath('/admin/reportes/encuestas-satisfaccion');
    return { success: true, id: surveyRef.id };
  } catch (error: any) {
    console.error("Error saving satisfaction survey:", error);
    return { success: false, error: error.message };
  }
}

export async function getSatisfaccionSurveys(): Promise<(SatisfaccionMantenimientoData & { id: string })[]> {
  try {
    const surveysCollection = collection(db, 'encuestasSatisfaccion');
    const q = query(surveysCollection); // No orderBy
    const querySnapshot = await getDocs(q);
    const data = querySnapshot.docs.map(doc => {
      const docData = doc.data();
      return {
        id: doc.id,
        ...docData,
        fechaCreacion: toISOStringOrNull(docData.fechaCreacion),
      } as SatisfaccionMantenimientoData & { id: string };
    });

    // Sort in code
    data.sort((a,b) => new Date(b.fechaCreacion as Date).getTime() - new Date(a.fechaCreacion as Date).getTime());
    return data;
  } catch (error) {
    console.error("Error fetching satisfaction surveys: ", error);
    return [];
  }
}

export async function getSatisfaccionMantenimiento(actaId: string): Promise<SatisfaccionMantenimientoData | null> {
    try {
        const querySnapshot = await getDocs(collection(db, 'encuestasSatisfaccion'));
        const docSnap = querySnapshot.docs.find(doc => doc.data().actaId === actaId);
        if (!docSnap) return null;
        
        const data = docSnap.data();
        return {
            ...data,
            fechaCreacion: toISOStringOrNull(data.fechaCreacion),
        } as SatisfaccionMantenimientoData;
    } catch (error) {
        console.error("Error fetching satisfaction survey by actaId: ", error);
        return null;
    }
}

export async function getEncuestaPreguntas(): Promise<(EncuestaPreguntaData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'encuestaPreguntas');
    const q = query(collectionRef); // No orderBy
    const querySnapshot = await getDocs(q);
    const data = querySnapshot.docs.map(doc => {
      const docData = doc.data();
      return { id: doc.id, ...docData, createdAt: toISOStringOrNull(docData.createdAt) } as EncuestaPreguntaData & { id: string };
    });
    // Sort in code
    data.sort((a, b) => (a.createdAt && b.createdAt) ? new Date(a.createdAt as Date).getTime() - new Date(b.createdAt as Date).getTime() : 0);
    return data;
  } catch (error) {
    console.error("Error fetching survey questions: ", error);
    return [];
  }
}

export async function saveEncuestaPregunta(data: EncuestaPreguntaData): Promise<{ id?: string, error?: string, issues?: ZodIssue[] }> {
    const validation = EncuestaPreguntaSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }
    try {
        const payload = { ...validation.data, createdAt: Timestamp.now() };
        const docRef = await addDoc(collection(db, 'encuestaPreguntas'), payload);
        revalidatePath('/satisfaccion/administracion');
        return { id: docRef.id };
    } catch (error: any) {
        return { error: `Failed to save question. Details: ${error.message}` };
    }
}

export async function updateEncuestaPregunta(id: string, data: EncuestaPreguntaData): Promise<{ success: boolean, error?: string }> {
     const validation = EncuestaPreguntaSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    try {
        const docRef = doc(db, 'encuestaPreguntas', id);
        await updateDoc(docRef, validation.data as any);
        revalidatePath('/satisfaccion/administracion');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteEncuestaPregunta(id: string): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'encuestaPreguntas', id);
        await deleteDoc(docRef);
        revalidatePath('/satisfaccion/administracion');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

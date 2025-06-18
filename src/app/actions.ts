
'use server';

import { db } from '@/lib/firebase';
import { ActaDataSchema, type ActaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

export async function saveActa(data: ActaData): Promise<{ id?: string; error?: string; issues?: z.ZodIssue[] }> {
  const validation = ActaDataSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  try {
    const docData = { ...validation.data, fechaCreacion: Timestamp.now() };
    const docRef = await addDoc(collection(db, 'actas'), docData);
    revalidatePath('/actas'); // Revalidate the list page
    revalidatePath(`/actas/${docRef.id}`); // Revalidate specific acta page if accessed directly
    return { id: docRef.id };
  } catch (error) {
    console.error("Error saving acta: ", error);
    return { error: 'Failed to save acta. See server logs for details.' };
  }
}

export async function getActas(): Promise<(ActaData & { id: string })[]> {
  try {
    const actasCollection = collection(db, 'actas');
    // Order by fechaCreacion in descending order
    const q = query(actasCollection, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    const actas = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(), // Convert Timestamp to Date
      } as ActaData & { id: string };
    });
    return actas;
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
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(), // Convert Timestamp to Date
      } as ActaData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching acta: ", error);
    return null;
  }
}

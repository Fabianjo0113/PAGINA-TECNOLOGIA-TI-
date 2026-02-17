
'use server';

import { db } from '@/lib/firebase';
import { TelepresenciaEventSchema, type TelepresenciaEventData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, updateDoc, where, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { createEvents } from 'ics';

const toISOorNull = (date: any): string | null => {
    if (date instanceof Timestamp) {
        return date.toDate().toISOString();
    }
    if (date instanceof Date) {
        return date.toISOString();
    }
    return null;
};

type Evento = TelepresenciaEventData & { id: string };
export async function saveTelepresenciaEvent(data: TelepresenciaEventData): Promise<{ success: boolean; error?: string, conflictError?: boolean, conflictingEvent?: Evento }> {
    const validation = TelepresenciaEventSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: validation.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') };
    }
    const { start, end, rooms } = validation.data;

    // Simplified query to get all potentially conflicting events
    const eventsCollection = collection(db, 'telepresencia');
    const q = query(
        eventsCollection,
        where('end', '>', Timestamp.fromDate(start))
    );

    try {
        const querySnapshot = await getDocs(q);
        const conflictingEventDoc = querySnapshot.docs.find(doc => {
            const event = doc.data() as TelepresenciaEventData;
            const eventStart = (event.start as any).toDate(); // Convert Timestamp to Date
            const eventEnd = (event.end as any).toDate(); // Convert Timestamp to Date
            
            const hasRoomConflict = event.rooms.some(room => rooms.includes(room));
            if (!hasRoomConflict) {
                return false;
            }

            // Check for overlap: (StartA < EndB) and (EndA > StartB)
            return start < eventEnd && end > eventStart;
        });

        if (conflictingEventDoc) {
            const conflictData = conflictingEventDoc.data() as TelepresenciaEventData;
            return {
                success: false,
                error: `Conflicto de horario. La sala ya está reservada para "${conflictData.title}" en ese horario.`,
                conflictError: true,
                conflictingEvent: {
                    ...conflictData,
                    id: conflictingEventDoc.id,
                    start: (conflictData.start as any).toDate().toISOString(),
                    end: (conflictData.end as any).toDate().toISOString(),
                } as unknown as Evento
            };
        }

        // If no conflict, proceed to save
        const payload = { ...validation.data, createdAt: Timestamp.now() };
        await addDoc(eventsCollection, payload);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };

    } catch (error: any) {
        console.error("Error checking for conflicts or saving event:", error);
        return { success: false, error: `Error en la base de datos: ${error.message}` };
    }
}


export async function getTelepresenciaEvents(): Promise<(TelepresenciaEventData & { id: string })[]> {
  try {
    const q = query(collection(db, 'telepresencia')); // No orderBy
    const querySnapshot = await getDocs(q);
    const data = querySnapshot.docs.map(doc => {
        const docData = doc.data();
        return { 
            id: doc.id,
            ...docData,
            start: toISOorNull(docData.start),
            end: toISOorNull(docData.end),
            createdAt: toISOorNull(docData.createdAt),
        } as unknown as TelepresenciaEventData & { id: string };
    });

    // Sort in code
    data.sort((a, b) => new Date(a.start as string).getTime() - new Date(b.start as string).getTime());
    return data;

  } catch (error) {
    console.error("Error fetching telepresencia events:", error);
    return [];
  }
}

export async function updateTelepresenciaEvent(id: string, data: Partial<TelepresenciaEventData>): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'telepresencia', id);
        await updateDoc(docRef, data);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteTelepresenciaEvent(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'telepresencia', id);
        await deleteDoc(docRef);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function generateIcsFile(event: TelepresenciaEventData): Promise<{ value: string | null; error: string | null }> {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const startArray: [number, number, number, number, number] = [start.getFullYear(), start.getMonth() + 1, start.getDate(), start.getHours(), start.getMinutes()];
  const endArray: [number, number, number, number, number] = [end.getFullYear(), end.getMonth() + 1, end.getDate(), end.getHours(), end.getMinutes()];

  const eventDetails = {
    title: event.title,
    description: event.observation || '',
    start: startArray,
    end: endArray,
    location: event.rooms.join(', '),
    organizer: { name: 'Mutual Ser', email: event.user },
  };

  return new Promise((resolve) => {
    createEvents([eventDetails], (error, value) => {
      if (error) {
        console.error(error);
        resolve({ error: "No se pudo generar el archivo .ics", value: null });
        return;
      }
      resolve({ value, error: null });
    });
  });
}

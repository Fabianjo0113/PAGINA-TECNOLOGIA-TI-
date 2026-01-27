
'use server';

import { db } from '@/lib/firebase';
import { collection, getDocs, doc, addDoc, updateDoc, Timestamp, orderBy, query, getDoc, arrayUnion } from 'firebase/firestore';
import type { TaskData } from '@/lib/schema';
import { TaskSchema } from '@/lib/schema';
import { revalidatePath } from 'next/cache';
import { getUserProfile } from './users';

const toISOStringOrNull = (date: any): string | null => {
    if (!date) return null;
    if (date instanceof Timestamp) return date.toDate().toISOString();
    if (date instanceof Date) return date.toISOString();
    if (typeof date === 'string' || typeof date === 'number') {
        const d = new Date(date);
        if (!isNaN(d.getTime())) return d.toISOString();
    }
    return null;
};


export async function getTasks(): Promise<(TaskData & { id: string })[]> {
    try {
        const tasksCollection = collection(db, 'tasks');
        const q = query(tasksCollection, orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: toISOStringOrNull(data.createdAt),
                updatedAt: toISOStringOrNull(data.updatedAt),
                dueDate: toISOStringOrNull(data.dueDate),
                history: (data.history || []).map((entry: any) => ({
                    ...entry,
                    timestamp: toISOStringOrNull(entry.timestamp)
                }))
            } as unknown as TaskData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching tasks: ", error);
        return [];
    }
}

export async function saveTask(data: TaskData, userId: string): Promise<{ success: boolean; id?: string; error?: string }> {
    const validation = TaskSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: validation.error.message };
    }
    try {
        const userProfile = await getUserProfile(userId);

        const initialHistoryEntry = {
            timestamp: Timestamp.now(),
            userId: userId,
            userName: userProfile?.displayName || 'Sistema',
            action: 'Creación de Tarea',
            details: `Tarea creada con prioridad ${data.priority}.`,
        };

        const docRef = await addDoc(collection(db, 'tasks'), {
            ...validation.data,
            history: [initialHistoryEntry],
            reporterId: userId,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
        });
        revalidatePath('/soporte/tareas');
        return { success: true, id: docRef.id };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateTask(id: string, data: Partial<TaskData>, userId: string, comment?: string): Promise<{ success: boolean; error?: string }> {
    const validation = TaskSchema.partial().safeParse(data);
     if (!validation.success) {
        return { success: false, error: validation.error.message };
    }
    try {
        const docRef = doc(db, 'tasks', id);
        const currentDoc = await getDoc(docRef);
        if (!currentDoc.exists()) {
            return { success: false, error: 'Task not found.' };
        }
        const oldData = currentDoc.data() as TaskData;
        const userProfile = await getUserProfile(userId);
        
        let action = 'Actualización de Tarea';
        let details = comment || 'Tarea actualizada.';

        if (data.status && data.status !== oldData.status) {
            action = 'Cambio de Estado';
            details = `Estado cambiado de ${oldData.status || 'N/A'} a ${data.status}.`;
            if (comment) {
                details += ` Motivo: ${comment}`;
            }
        } else if (comment) {
            action = 'Comentario Agregado';
            details = comment;
        }

        const historyEntry = {
          timestamp: Timestamp.now(),
          userId: userId,
          userName: userProfile?.displayName || 'Sistema',
          action,
          details,
        };
        
        const payload: any = {
            ...validation.data,
            history: arrayUnion(historyEntry),
            updatedAt: Timestamp.now(),
        };

        // If the new status is 'COMPLETED', also update the resolutionDetails field for quick access
        if (data.status === 'COMPLETADO' && comment) {
            payload.resolutionDetails = comment;
        }


        await updateDoc(docRef, payload);
        revalidatePath('/soporte/tareas');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

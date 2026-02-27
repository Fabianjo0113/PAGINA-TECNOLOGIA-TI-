
'use server';

import { db } from '@/lib/firebase';
import { collection, getDocs, doc, addDoc, updateDoc, Timestamp, orderBy, query, getDoc, arrayUnion, where, deleteDoc } from 'firebase/firestore';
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


export async function getTasks(options?: { userId?: string }): Promise<(TaskData & { id: string })[]> {
    try {
        const tasksCollection = collection(db, 'tasks');
        let q = query(tasksCollection);

        if (options?.userId) {
            q = query(tasksCollection, where('reporterId', '==', options.userId));
        }

        const querySnapshot = await getDocs(q);
        
        let data = querySnapshot.docs.map(doc => {
            const docData = doc.data();
            return {
                id: doc.id,
                ...docData,
                createdAt: toISOStringOrNull(docData.createdAt),
                updatedAt: toISOStringOrNull(docData.updatedAt),
                dueDate: toISOStringOrNull(docData.dueDate),
                startDate: toISOStringOrNull(docData.startDate),
                endDate: toISOStringOrNull(docData.endDate),
                history: (docData.history || []).map((entry: any) => ({
                    ...entry,
                    timestamp: toISOStringOrNull(entry.timestamp)
                }))
            } as unknown as TaskData & { id: string };
        });

        // Sort in code
        data.sort((a, b) => new Date(b.createdAt as string).getTime() - new Date(a.createdAt as string).getTime());
        return data;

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

        let details = `Tarea creada con prioridad ${data.priority}.`;
        if (data.assigneeId) {
            const assigneeProfile = await getUserProfile(data.assigneeId);
            details = `Tarea creada con prioridad ${data.priority} y asignada a ${assigneeProfile?.displayName || 'Desconocido'}.`;
        }

        const initialHistoryEntry = {
            timestamp: Timestamp.now(),
            userId: userId,
            userName: userProfile?.displayName || 'Sistema',
            action: 'Creación de Tarea',
            details: details,
        };

        const docRef = await addDoc(collection(db, 'tasks'), {
            ...validation.data,
            history: [initialHistoryEntry],
            reporterId: userId,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            startDate: data.startDate ? Timestamp.fromDate(new Date(data.startDate)) : null,
            endDate: data.endDate ? Timestamp.fromDate(new Date(data.endDate)) : null,
        });
        revalidatePath('/soporte/tareas');
        revalidatePath('/soporte/centro-ayuda');
        revalidatePath('/operaciones/planeador');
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
        
        if (data.startDate) payload.startDate = Timestamp.fromDate(new Date(data.startDate as string));
        if (data.endDate) payload.endDate = Timestamp.fromDate(new Date(data.endDate as string));


        // If the new status is 'COMPLETADO', also update the resolutionDetails field for quick access
        if (data.status === 'COMPLETADO' && comment) {
            payload.resolutionDetails = comment;
        }


        await updateDoc(docRef, payload);
        revalidatePath('/soporte/tareas');
        revalidatePath('/operaciones/planeador');
        revalidatePath('/soporte/centro-ayuda');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteTask(id: string): Promise<{ success: boolean; error?: string }> {
    if (!id) return { success: false, error: "Task ID is required." };
    try {
        await deleteDoc(doc(db, "tasks", id));
        revalidatePath('/operaciones/planeador');
        revalidatePath('/soporte/centro-ayuda');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting task:", error);
        return { success: false, error: error.message };
    }
}

'use server';

import { db } from '@/lib/firebase';
import { collection, getDocs, doc, addDoc, updateDoc, Timestamp, orderBy, query } from 'firebase/firestore';
import type { TaskData } from '@/lib/schema';
import { TaskSchema } from '@/lib/schema';
import { revalidatePath } from 'next/cache';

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
            } as unknown as TaskData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching tasks: ", error);
        return [];
    }
}

export async function saveTask(data: TaskData): Promise<{ success: boolean; id?: string; error?: string }> {
    const validation = TaskSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: validation.error.message };
    }
    try {
        const docRef = await addDoc(collection(db, 'tasks'), {
            ...validation.data,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
        });
        revalidatePath('/soporte/tareas');
        return { success: true, id: docRef.id };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateTask(id: string, data: Partial<TaskData>): Promise<{ success: boolean; error?: string }> {
    const validation = TaskSchema.partial().safeParse(data);
     if (!validation.success) {
        return { success: false, error: validation.error.message };
    }
    try {
        const docRef = doc(db, 'tasks', id);
        await updateDoc(docRef, {
            ...validation.data,
            updatedAt: Timestamp.now(),
        });
        revalidatePath('/soporte/tareas');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

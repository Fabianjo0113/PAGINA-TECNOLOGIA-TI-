'use server';

import { db } from '@/lib/firebase';
import { collection, getDocs, orderBy, query, Timestamp } from 'firebase/firestore';
import type { TaskData } from '@/lib/schema';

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

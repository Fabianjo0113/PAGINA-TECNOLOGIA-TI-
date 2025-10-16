'use server';

import { db } from '@/lib/firebase';
import { MantenimientoProgramadoSchema, type MantenimientoProgramadoData } from '@/lib/schema';
import { collection, doc, Timestamp, orderBy, query, writeBatch, getDocs, updateDoc, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

export async function saveMantenimientosBatch(tasks: Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>[]): Promise<{ success: boolean; error?: string; count?: number }> {
    const batch = writeBatch(db);
    let count = 0;

    tasks.forEach(task => {
        const validation = MantenimientoProgramadoSchema.omit({ id: true, createdAt: true }).safeParse(task);
        if (validation.success) {
            const docRef = doc(collection(db, 'mantenimientosProgramados'));
            batch.set(docRef, { ...validation.data, createdAt: Timestamp.now() });
            count++;
        } else {
            console.warn("Skipping invalid task data:", validation.error);
        }
    });

    try {
        await batch.commit();
        revalidatePath('/mantenimiento/cronograma');
        return { success: true, count };
    } catch (error: any) {
        console.error("Error saving maintenance batch:", error);
        return { success: false, error: error.message };
    }
}

export async function getMantenimientosProgramados(): Promise<(MantenimientoProgramadoData & { id: string })[]> {
    try {
        const q = query(collection(db, 'mantenimientosProgramados'), orderBy('date', 'asc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                date: (data.date as Timestamp).toDate(),
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as MantenimientoProgramadoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching scheduled maintenances:", error);
        return [];
    }
}

export async function updateMantenimientoProgramado(id: string, data: Partial<MantenimientoProgramadoData>): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'mantenimientosProgramados', id);
        await updateDoc(docRef, data);
        revalidatePath('/mantenimiento/cronograma');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating scheduled maintenance:", error);
        return { success: false, error: error.message };
    }
}

export async function deleteMantenimientoProgramado(id: string): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'mantenimientosProgramados', id);
        await deleteDoc(docRef);
        revalidatePath('/mantenimiento/cronograma');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting scheduled maintenance:", error);
        return { success: false, error: error.message };
    }
}

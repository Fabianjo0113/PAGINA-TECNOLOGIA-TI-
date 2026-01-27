
"use server";

import { db } from '@/lib/firebase';
import { SedeDataSchema, type SedeData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, setDoc, updateDoc, deleteDoc, orderBy, query, where, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { viaticosData } from '../viaticos-data';

export async function saveSede(data: Omit<SedeData, 'id'>, id?: string): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = SedeDataSchema.omit({ id: true }).safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed", issues: validation.error.issues };
    }

    try {
        let docId = id;
        if (docId) {
            const docRef = doc(db, 'sedes', docId);
            await updateDoc(docRef, validation.data);
        } else {
            const docRef = await addDoc(collection(db, 'sedes'), validation.data);
            docId = docRef.id;
        }
        revalidatePath('/admin/sedes');
        return { success: true, id: docId };
    } catch (error: any) {
        console.error("Error saving sede:", error);
        return { success: false, error: `Failed to save sede. Details: ${error.message}` };
    }
}

export async function getSedes(): Promise<(SedeData & { id: string })[]> {
    try {
        const sedesCollection = collection(db, 'sedes');
        const q = query(sedesCollection, orderBy('regional'), orderBy('municipio'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as SedeData & { id: string }));
    } catch (error) {
        console.error("Error fetching sedes:", error);
        return [];
    }
}

export async function deleteSede(id: string): Promise<{ success: boolean; error?: string }> {
    if (!id) {
        return { success: false, error: "Sede ID is required." };
    }
    const docRef = doc(db, 'sedes', id);
    try {
        await deleteDoc(docRef);
        revalidatePath('/admin/sedes');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting sede:", error);
        return { success: false, error: `Failed to delete sede. Details: ${error.message}` };
    }
}

export async function seedSedesFromViaticosData(): Promise<{ success: boolean; message?: string }> {
    try {
        const uniqueSedes = new Map<string, SedeData>();
        
        viaticosData.forEach(item => {
            const municipioUpper = item.municipio.toUpperCase();
            if (!uniqueSedes.has(municipioUpper)) {
                uniqueSedes.set(municipioUpper, {
                    regional: item.section,
                    municipio: item.municipio,
                    direccion: '',
                    telefono: '',
                    celular: '',
                    codigo: ''
                });
            }
        });
        
        const sedesCollection = collection(db, 'sedes');
        const batch = writeBatch(db);
        let count = 0;

        for (const sedeData of uniqueSedes.values()) {
            const docRef = doc(sedesCollection);
            batch.set(docRef, sedeData);
            count++;
        }

        await batch.commit();
        revalidatePath('/admin/sedes');
        return { success: true, message: `${count} sedes fueron inicializadas desde los datos de viáticos.` };

    } catch (error: any) {
        console.error("Error seeding sedes:", error);
        return { success: false, message: "No se pudo inicializar la base de datos de sedes." };
    }
}

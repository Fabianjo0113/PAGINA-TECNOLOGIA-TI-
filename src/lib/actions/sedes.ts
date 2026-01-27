
'use server';

import { db } from '@/lib/firebase';
import { SedeDataSchema, type SedeData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, setDoc, updateDoc, deleteDoc, orderBy, query, where, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { regionalData } from '../nomenclatura-data';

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
        const q = query(sedesCollection);
        const querySnapshot = await getDocs(q);
        let sedes = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as SedeData & { id: string }));

        if (sedes.length === 0) {
            const seedResult = await seedSedesFromRegionalData();
            if (seedResult.success) {
                const newDataSnapshot = await getDocs(q);
                sedes = newDataSnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                } as SedeData & { id: string }));
            }
        }
        
        sedes.sort((a, b) => {
            const regionalComp = (a.regional || '').localeCompare(b.regional || '');
            if (regionalComp !== 0) return regionalComp;
            return (a.municipio || '').localeCompare(b.municipio || '');
        });

        return sedes;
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

export async function deleteMultipleSedes(ids: string[]): Promise<{ success: boolean; error?: string; deletedCount?: number }> {
    if (!ids || ids.length === 0) {
        return { success: false, error: 'No IDs provided' };
    }

    const batch = writeBatch(db);
    ids.forEach(id => {
        const docRef = doc(db, 'sedes', id);
        batch.delete(docRef);
    });

    try {
        await batch.commit();
        revalidatePath('/admin/sedes');
        return { success: true, deletedCount: ids.length };
    } catch (error: any) {
        console.error("Error deleting multiple sedes:", error);
        return { success: false, error: error.message };
    }
}

export async function seedSedesFromRegionalData(): Promise<{ success: boolean; message?: string }> {
    try {
        const uniqueSedes = new Map<string, SedeData>();
        
        regionalData.forEach(item => {
            const key = `${item.municipio.toUpperCase()}-${item.departamento.toUpperCase()}`;
            if (!uniqueSedes.has(key)) {
                uniqueSedes.set(key, {
                    regional: item.departamento,
                    municipio: item.municipio,
                    codigo: item.nom,
                    direccion: '', // Start with empty values
                    telefono: '',
                    celular: '',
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
        return { success: true, message: `${count} sedes fueron inicializadas desde los datos de nomenclatura.` };

    } catch (error: any) {
        console.error("Error seeding sedes:", error);
        return { success: false, message: "No se pudo inicializar la base de datos de sedes." };
    }
}


export async function importSedes(data: SedeData[]): Promise<{ success: boolean; error?: string; createdCount?: number; updatedCount?: number; skippedCount?: number; }> {
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const BATCH_SIZE = 499;

    try {
        const sedesCollection = collection(db, 'sedes');
        const allDocsSnapshot = await getDocs(sedesCollection);
        const existingSedes = new Map<string, string>(); // Key: "municipio-regional", Value: doc.id
        allDocsSnapshot.forEach(doc => {
            const docData = doc.data() as SedeData;
            const key = `${docData.municipio?.trim().toLowerCase()}-${docData.regional?.trim().toLowerCase()}`;
            existingSedes.set(key, doc.id);
        });

        for (let i = 0; i < data.length; i += BATCH_SIZE) {
            const batch = writeBatch(db);
            const chunk = data.slice(i, i + BATCH_SIZE);

            for (const record of chunk) {
                const validation = SedeDataSchema.omit({ id: true }).safeParse(record);
                if (!validation.success) {
                    console.warn("Skipping invalid record for import:", validation.error);
                    skippedCount++;
                    continue;
                }

                const payload = validation.data;
                const municipio = payload.municipio?.trim().toLowerCase();
                const regional = payload.regional?.trim().toLowerCase();
                
                if (!municipio || !regional) {
                    console.warn("Skipping record without 'municipio' or 'regional':", payload);
                    skippedCount++;
                    continue;
                }
                
                const key = `${municipio}-${regional}`;
                const existingDocId = existingSedes.get(key);
                
                if (existingDocId) {
                    const docRef = doc(sedesCollection, existingDocId);
                    batch.update(docRef, payload);
                    updatedCount++;
                } else {
                    const newDocRef = doc(sedesCollection);
                    batch.set(newDocRef, payload);
                    createdCount++;
                }
            }
            await batch.commit();
        }

        revalidatePath('/admin/sedes');
        return { success: true, createdCount, updatedCount, skippedCount };

    } catch (error: any) {
        console.error("Error importing sedes data:", error);
        return { success: false, error: error.message };
    }
}

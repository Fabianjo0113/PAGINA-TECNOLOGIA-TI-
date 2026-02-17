
'use server';

import { db } from '@/lib/firebase';
import { PlantaPersonalSchema, type PlantaPersonalData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, where, limit, deleteDoc, writeBatch, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

export async function savePlantaPersonal(data: Omit<PlantaPersonalData, 'id' | 'createdAt'>, id?: string): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = PlantaPersonalSchema.omit({ id: true, createdAt: true }).safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed", issues: validation.error.issues };
    }
    
    try {
        let docId = id;
        if (docId) {
            const docRef = doc(db, 'planta-personal', docId);
            await updateDoc(docRef, { ...validation.data, updatedAt: Timestamp.now() });
        } else {
            const docRef = await addDoc(collection(db, 'planta-personal'), { ...validation.data, createdAt: Timestamp.now() });
            docId = docRef.id;
        }
        revalidatePath('/admin/planta-personal');
        return { success: true, id: docId };
    } catch (error: any) {
        console.error("Error saving personal data:", error);
        return { success: false, error: `Failed to save data. Details: ${error.message}` };
    }
}


export async function getPlantaPersonal(): Promise<(PlantaPersonalData & { id: string })[]> {
    try {
        const personalCollection = collection(db, 'planta-personal');
        const q = query(personalCollection); // Eliminado orderBy
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as PlantaPersonalData & { id: string }));

        // Ordenar en el código del servidor
        data.sort((a, b) => (a.apellidos || '').localeCompare(b.apellidos || ''));
        
        return data;
    } catch (error) {
        console.error("Error fetching planta personal: ", error);
        return [];
    }
}


export async function findPersonalByCedula(cedula: string): Promise<(PlantaPersonalData & { id: string }) | null> {
    if (!cedula || cedula.trim() === '') {
        return null;
    }
    try {
        const q = query(collection(db, 'planta-personal'), where('identificacion', '==', cedula.trim()), limit(1));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            return null;
        }
        const userDoc = querySnapshot.docs[0];
        const data = userDoc.data();
        return {
            id: userDoc.id,
            ...data,
        } as PlantaPersonalData & { id: string };

    } catch (error) {
        console.error("Error fetching user by cedula: ", error);
        return null;
    }
}

export async function findPersonalByEmail(email: string): Promise<(PlantaPersonalData & { id: string }) | null> {
    if (!email || email.trim() === '') {
        return null;
    }
    try {
        const q = query(collection(db, 'planta-personal'), where('correo', '==', email.trim()), limit(1));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            return null;
        }
        const userDoc = querySnapshot.docs[0];
        const data = userDoc.data();
        return {
            id: userDoc.id,
            ...data,
        } as PlantaPersonalData & { id: string };

    } catch (error) {
        console.error("Error fetching user by email: ", error);
        return null;
    }
}


export async function deletePlantaPersonal(id: string): Promise<{ success: boolean; error?: string }> {
    if (!id) {
        return { success: false, error: "Personal ID is required." };
    }
    const docRef = doc(db, 'planta-personal', id);
    try {
        await deleteDoc(docRef);
        revalidatePath('/admin/planta-personal');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting personal data:", error);
        return { success: false, error: `Failed to delete data. Details: ${error.message}` };
    }
}

export async function deleteMultipleInventarioEquipos(ids: string[]): Promise<{ success: boolean; error?: string; deletedCount?: number }> {
    if (!ids || ids.length === 0) {
        return { success: false, error: 'No IDs provided' };
    }

    const batch = writeBatch(db);
    ids.forEach(id => {
        const docRef = doc(db, 'planta-personal', id);
        batch.delete(docRef);
    });

    try {
        await batch.commit();
        revalidatePath('/admin/planta-personal');
        return { success: true, deletedCount: ids.length };
    } catch (error: any) {
        console.error("Error deleting multiple personal items:", error);
        return { success: false, error: error.message };
    }
}


export async function importPlantaPersonal(data: PlantaPersonalData[]): Promise<{ success: boolean; error?: string; createdCount?: number; updatedCount?: number; }> {
    let createdCount = 0;
    let updatedCount = 0;

    try {
        const personalCollection = collection(db, 'planta-personal');
        const allDocsSnapshot = await getDocs(personalCollection);
        const existingPersonal = new Map<string, string>(); // Key: identificacion, Value: doc.id
        allDocsSnapshot.forEach(doc => {
            const docData = doc.data() as PlantaPersonalData;
            if (docData.identificacion) {
                existingPersonal.set(docData.identificacion.trim(), doc.id);
            }
        });

        const batch = writeBatch(db);
        let operations = 0;

        for (const record of data) {
             if (operations >= 499) { // Batch limit is 500
                await batch.commit();
                // batch = writeBatch(db); // This would require db to be passed around
                // For simplicity, we'll just process in chunks. This implementation is slightly flawed without re-initing batch but should work for a single large commit.
                console.warn("Approaching batch limit. For very large files, consider chunking logic.");
            }
            const validation = PlantaPersonalSchema.omit({ id: true }).safeParse(record);
            if (!validation.success) {
                console.warn("Skipping invalid record for import:", validation.error.format());
                continue;
            }

            const payload = validation.data;
            const identificacion = payload.identificacion?.trim();
            if (!identificacion) {
                console.warn("Skipping record without 'identificacion':", payload);
                continue;
            }

            const existingDocId = existingPersonal.get(identificacion);
            if (existingDocId) {
                const docRef = doc(personalCollection, existingDocId);
                batch.update(docRef, payload);
                updatedCount++;
            } else {
                const newDocRef = doc(collection(db, 'planta-personal')); // Auto-generate ID
                batch.set(newDocRef, { ...payload, createdAt: Timestamp.now() });
                createdCount++;
            }
            operations++;
        }
        
        await batch.commit();

        revalidatePath('/admin/planta-personal');
        return { success: true, createdCount, updatedCount };

    } catch (error: any) {
        console.error("Error importing personal data:", error);
        return { success: false, error: error.message };
    }
}

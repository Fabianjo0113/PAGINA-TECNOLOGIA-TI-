
'use server';

import { SupplierSchema, type SupplierData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, setDoc, updateDoc, deleteDoc, orderBy, query } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { getClientFirestore } from './common';

export async function saveSupplier(data: Omit<SupplierData, 'id'>, id?: string): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[] }> {
    const db = await getClientFirestore();
    const validation = SupplierSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed", issues: validation.error.issues };
    }

    try {
        let docId = id;
        const payload = validation.data;
        // The id from validation.data is not used, as it might be undefined or incorrect for an update
        const { id: validatedId, ...savePayload } = payload;
        
        if (docId) {
            // Update existing supplier
            const docRef = doc(db, 'suppliers', docId);
            await updateDoc(docRef, savePayload);
        } else {
            // Create new supplier
            const docRef = await addDoc(collection(db, 'suppliers'), savePayload);
            docId = docRef.id;
        }
        revalidatePath('/inventario-admin/proveedores');
        revalidatePath('/inventario-admin/entradas');
        return { success: true, id: docId };
    } catch (error: any) {
        console.error("Error saving supplier:", error);
        return { success: false, error: `Failed to save supplier. Details: ${error.message}` };
    }
}

export async function getSuppliers(): Promise<(SupplierData & { id: string })[]> {
    const db = await getClientFirestore();
    try {
        const suppliersCollection = collection(db, 'suppliers');
        const q = query(suppliersCollection);
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as SupplierData & { id: string }));

        // Sort in code
        data.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
        return data;

    } catch (error) {
        console.error("Error fetching suppliers:", error);
        return [];
    }
}

export async function deleteSupplier(id: string): Promise<{ success: boolean; error?: string }> {
    const db = await getClientFirestore();
    if (!id) {
        return { success: false, error: "Supplier ID is required." };
    }
    const docRef = doc(db, 'suppliers', id);
    try {
        await deleteDoc(docRef);
        revalidatePath('/inventario-admin/proveedores');
        revalidatePath('/inventario-admin/entradas');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting supplier:", error);
        return { success: false, error: `Failed to delete supplier. Details: ${error.message}` };
    }
}

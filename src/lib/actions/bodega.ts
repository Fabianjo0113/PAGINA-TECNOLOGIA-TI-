
'use server';

import { db } from '@/lib/firebase';
import { BodegaItemSchema, type BodegaItemData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, setDoc, updateDoc, deleteDoc, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { toISOStringOrNull } from './utils';

export async function getBodegaItems(options: { userRegional?: string | null, isAdmin: boolean }): Promise<(BodegaItemData & { id: string })[]> {
    try {
        const itemsCollection = collection(db, 'bodega_items');
        let q;
        if (options.isAdmin) {
            // Admin sees all, ordered by bodega then name
            q = query(itemsCollection, orderBy('bodegaId', 'asc'), orderBy('nombre', 'asc'));
        } else if (options.userRegional) {
            // User sees only their regional's items
            q = query(itemsCollection, where('bodegaId', '==', options.userRegional), orderBy('nombre', 'asc'));
        } else {
            // No regional provided and not an admin, return empty to prevent data leakage
            return [];
        }

        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            lastUpdated: toISOStringOrNull(doc.data().lastUpdated),
        } as BodegaItemData & { id: string }));
    } catch (error) {
        console.error("Error fetching bodega items: ", error);
        return [];
    }
}


export async function saveBodegaItem(data: BodegaItemData, id?: string): Promise<{ success: boolean, id?: string, error?: string }> {
    const validation = BodegaItemSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    
    try {
        const payload = {
            ...validation.data,
            lastUpdated: Timestamp.now(),
        };
        let docId = id;
        if (docId) {
            const docRef = doc(db, 'bodega_items', docId);
            await updateDoc(docRef, payload);
        } else {
            const docRef = await addDoc(collection(db, 'bodega_items'), payload);
            docId = docRef.id;
        }
        revalidatePath('/bodega');
        return { success: true, id: docId };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteBodegaItem(id: string): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'bodega_items', id);
        await deleteDoc(docRef);
        revalidatePath('/bodega');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

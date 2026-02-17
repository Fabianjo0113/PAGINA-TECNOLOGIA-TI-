
'use server';

import { db } from '@/lib/firebase';
import { TutorialSchema, type TutorialData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, where, limit, deleteDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

/**
 * Saves a new or updates an existing tutorial in Firestore.
 * @param {TutorialData} data - The tutorial data to save.
 * @param {string} [id] - The ID of the tutorial to update. If not provided, a new tutorial is created.
 * @returns {Promise<{ success: boolean; id?: string; slug?: string; error?: string; issues?: ZodIssue[] }>} An object indicating success or failure.
 */
export async function saveTutorial(data: TutorialData, id?: string): Promise<{ success: boolean; id?: string; slug?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = TutorialSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed", issues: validation.error.issues };
    }

    try {
        let docId = id;
        const payload = { ...validation.data };

        if (docId) {
            const docRef = doc(db, 'tutorials', docId);
            await updateDoc(docRef, { ...payload, updatedAt: Timestamp.now() });
        } else {
            const docRef = await addDoc(collection(db, 'tutorials'), { ...payload, createdAt: Timestamp.now() });
            docId = docRef.id;
        }

        revalidatePath('/tutoriales');
        revalidatePath(`/tutoriales/${data.slug}`);
        return { success: true, id: docId, slug: data.slug };
    } catch (error: any) {
        return { success: false, error: `Failed to save tutorial. Details: ${error.message}` };
    }
}


/**
 * Retrieves all tutorials from Firestore.
 * @returns {Promise<(TutorialData & { id: string })[]>} A promise that resolves to an array of tutorials.
 */
export async function getTutorials(): Promise<(TutorialData & { id: string })[]> {
    try {
        const tutorialsCollection = collection(db, 'tutorials');
        const q = query(tutorialsCollection); // No orderBy
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => {
            const docData = doc.data();
            return {
                id: doc.id,
                ...docData,
                createdAt: (docData.createdAt as Timestamp)?.toDate(),
            } as TutorialData & { id: string };
        });

        // Sort in code
        data.sort((a,b) => new Date(b.createdAt as Date).getTime() - new Date(a.createdAt as Date).getTime());
        return data;

    } catch (error) {
        console.error("Error fetching tutorials:", error);
        return [];
    }
}

/**
 * Retrieves a single tutorial by its slug.
 * @param {string} slug - The slug of the tutorial to retrieve.
 * @returns {Promise<(TutorialData & { id: string }) | null>} The tutorial data or null if not found.
 */
export async function getTutorialBySlug(slug: string): Promise<(TutorialData & { id: string }) | null> {
    try {
        const q = query(collection(db, 'tutorials'), where('slug', '==', slug), limit(1));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            return null;
        }
        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            createdAt: (data.createdAt as Timestamp)?.toDate(),
        } as TutorialData & { id: string };
    } catch (error) {
        console.error("Error fetching tutorial by slug:", error);
        return null;
    }
}

/**
 * Deletes a tutorial from Firestore.
 * @param {string} id - The ID of the tutorial to delete.
 * @returns {Promise<{ success: boolean; error?: string }>} An object indicating success or failure.
 */
export async function deleteTutorial(id: string): Promise<{ success: boolean; error?: string }> {
    if (!id) {
        return { success: false, error: "Tutorial ID is required." };
    }
    try {
        const docRef = doc(db, 'tutorials', id);
        await deleteDoc(docRef);
        revalidatePath('/tutoriales');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting tutorial:", error);
        return { success: false, error: error.message };
    }
}


'use server';

import { db } from '@/lib/firebase';
import { z } from 'zod';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, where, limit, deleteDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { defaultPresentations } from '@/lib/default-presentations';

const PresentationSectionSchema = z.object({
  title: z.string().min(1, "El título de la sección es requerido."),
  content: z.string().min(1, "El contenido de la sección es requerido."),
});

const PresentationSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "El título es requerido."),
  slug: z.string().min(1, "La URL (slug) es requerida."),
  description: z.string().min(1, "La descripción es requerida."),
  sections: z.array(PresentationSectionSchema).min(1, "Debe haber al menos una sección."),
  createdAt: z.union([z.date(), z.string()]).optional(),
});

type PresentationData = z.infer<typeof PresentationSchema>;

export async function savePresentation(data: PresentationData, id?: string): Promise<{ success: boolean; id?: string; error?: string; issues?: z.ZodIssue[] }> {
    const validation = PresentationSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed", issues: validation.error.issues };
    }
    
    try {
        let docId = id;
        const payload = { ...validation.data };

        if (docId) {
            const docRef = doc(db, 'presentations', docId);
            await updateDoc(docRef, { ...payload, updatedAt: Timestamp.now() });
        } else {
            const docRef = await addDoc(collection(db, 'presentations'), { ...payload, createdAt: Timestamp.now() });
            docId = docRef.id;
        }
        revalidatePath('/presentacion');
        revalidatePath(`/presentacion/${payload.slug}`);
        return { success: true, id: docId };
    } catch (error: any) {
        console.error("Error saving presentation:", error);
        return { success: false, error: `Failed to save presentation. Details: ${error.message}` };
    }
}

export async function getPresentations(): Promise<(PresentationData & { id: string })[]> {
    try {
        const q = query(collection(db, 'presentations'));
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as PresentationData & { id: string };
        });

        // Sort in code
        data.sort((a,b) => (b.createdAt as Date).getTime() - (a.createdAt as Date).getTime());
        return data;

    } catch (error) {
        console.error("Error fetching presentations:", error);
        return [];
    }
}

export async function getPresentationBySlug(slug: string): Promise<(PresentationData & { id: string }) | null> {
    try {
        const q = query(collection(db, 'presentations'), where('slug', '==', slug), limit(1));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            const docSnap = querySnapshot.docs[0];
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as PresentationData & { id: string };
        }
        
        // Fallback to default presentations if not found in DB
        const defaultPresentation = defaultPresentations.find(p => p.slug === slug);
        if (defaultPresentation) {
            return { ...defaultPresentation, createdAt: new Date() };
        }
        
        return null;
    } catch (error) {
        console.error("Error fetching presentation by slug:", error);
        return null;
    }
}

export async function deletePresentation(id: string): Promise<{ success: boolean; error?: string }> {
    if (!id) return { success: false, error: "Presentation ID is required." };
    try {
        await deleteDoc(doc(db, 'presentations', id));
        revalidatePath('/presentacion');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

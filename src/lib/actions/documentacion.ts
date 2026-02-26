
'use server';

import { db } from '@/lib/firebase';
import { DocumentoSchema, type DocumentoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, where, limit, deleteDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { toISOStringOrNull } from './utils';
import { defaultDocumentation } from '../default-documents';

export async function saveDocumento(data: DocumentoData, id?: string): Promise<{ success: boolean; id?: string; slug?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = DocumentoSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed", issues: validation.error.issues };
    }

    try {
        let docId = id;
        const payload = { ...validation.data, createdAt: Timestamp.now() };

        if (docId) {
            const docRef = doc(db, 'documentos', docId);
            await updateDoc(docRef, payload);
        } else {
            const docRef = await addDoc(collection(db, 'documentos'), payload);
            docId = docRef.id;
        }

        revalidatePath('/documentacion');
        revalidatePath(`/documentacion/${data.slug}`);
        return { success: true, id: docId, slug: data.slug };
    } catch (error: any) {
        return { success: false, error: `Failed to save document. Details: ${error.message}` };
    }
}

export async function getDocumentos(): Promise<(DocumentoData & { id: string })[]> {
    try {
        const q = query(collection(db, 'documentos'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        
        let data = querySnapshot.docs.map(doc => {
            const docData = doc.data();
            return {
                id: doc.id,
                ...docData,
                createdAt: toISOStringOrNull(docData.createdAt),
            } as DocumentoData & { id: string };
        });

        // Add default docs if they don't exist in the database
        const dbSlugs = new Set(data.map(d => d.slug));
        const missingDefaults = defaultDocumentation.filter(d => !dbSlugs.has(d.slug));
        
        return [...data, ...missingDefaults].sort((a,b) => (new Date(b.createdAt as string).getTime() || 0) - (new Date(a.createdAt as string).getTime() || 0));

    } catch (error) {
        console.error("Error fetching documentos:", error);
        return [...defaultDocumentation].sort((a,b) => (new Date(b.createdAt as string).getTime() || 0) - (new Date(a.createdAt as string).getTime() || 0));
    }
}

export async function getDocumentoBySlug(slug: string): Promise<(DocumentoData & { id: string }) | null> {
    try {
        const q = query(collection(db, 'documentos'), where('slug', '==', slug), limit(1));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
            const docSnap = querySnapshot.docs[0];
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                createdAt: toISOStringOrNull(data.createdAt),
            } as DocumentoData & { id: string };
        }
        
        const defaultDoc = defaultDocumentation.find(d => d.slug === slug);
        if (defaultDoc) {
            return defaultDoc;
        }

        return null;
    } catch (error) {
        console.error("Error fetching documento by slug:", error);
        return null;
    }
}

export async function deleteDocumento(id: string): Promise<{ success: boolean; error?: string }> {
    if (!id) return { success: false, error: "Document ID is required." };
    if (defaultDocumentation.some(d => d.id === id)) {
        return { success: false, error: "Los documentos por defecto no se pueden eliminar." };
    }
    try {
        await deleteDoc(doc(db, 'documentos', id));
        revalidatePath('/documentacion');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

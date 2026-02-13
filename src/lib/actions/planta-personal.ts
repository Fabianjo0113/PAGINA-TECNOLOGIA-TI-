
'use server';

import { db } from '@/lib/firebase';
import { PlantaPersonalSchema, type PlantaPersonalData, type UserProfileData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, setDoc, updateDoc, where, limit, deleteDoc, writeBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

export async function getPlantaPersonal(): Promise<(PlantaPersonalData & { id: string })[]> {
    try {
        const collectionRef = collection(db, 'planta-personal');
        const q = query(collectionRef);
        const querySnapshot = await getDocs(q);
        const personalList = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as PlantaPersonalData & { id: string };
        });
        personalList.sort((a, b) => (a.nombres || '').localeCompare(b.nombres || ''));
        return personalList;
    } catch (error) {
        console.error("Error fetching personal list: ", error);
        return [];
    }
}

export async function findPersonalByEmail(email: string): Promise<(PlantaPersonalData & { id: string }) | null> {
    if (!email) return null;
    try {
        const q = query(collection(db, 'planta-personal'), where('correo', '==', email.toLowerCase()), limit(1));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) return null;
        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
        } as PlantaPersonalData & { id: string };
    } catch (error) {
        console.error("Error finding personal by email:", error);
        return null;
    }
}

export async function findPersonalByCedula(cedula: string): Promise<(PlantaPersonalData & { id: string }) | null> {
    if (!cedula || !cedula.trim()) return null;
    try {
        // First, try searching in 'users' collection by 'documentoIdentidad'
        const usersCollection = collection(db, 'users');
        const q = query(usersCollection, where('documentoIdentidad', '==', cedula.trim()), limit(1));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
            const docSnap = querySnapshot.docs[0];
            const data = docSnap.data() as UserProfileData;
            
            // Adapt UserProfileData to PlantaPersonalData structure
            const [firstName, ...lastNameParts] = (data.displayName || '').split(' ');
            return {
                id: docSnap.id,
                identificacion: data.documentoIdentidad || cedula.trim(),
                nombres: data.firstName || firstName || '',
                apellidos: data.lastName || lastNameParts.join(' ') || '',
                descripcion_cargo: data.cargo || '',
                nombre_centro_costo: data.dependencia || '',
                correo: data.email || '',
            };
        }
        
        // Fallback to planta-personal collection
        const qPlanta = query(collection(db, 'planta-personal'), where('identificacion', '==', cedula.trim()), limit(1));
        const querySnapshotPlanta = await getDocs(qPlanta);
        if (querySnapshotPlanta.empty) return null;
        
        const docSnapPlanta = querySnapshotPlanta.docs[0];
        const dataPlanta = docSnapPlanta.data();
        return {
            id: docSnapPlanta.id,
            ...dataPlanta,
        } as PlantaPersonalData & { id: string };

    } catch (error) {
        console.error("Error finding personal by cedula:", error);
        return null;
    }
}


export async function savePlantaPersonal(data: PlantaPersonalData, id?: string): Promise<{ success: boolean; id?: string, error?: string, issues?: ZodIssue[] }> {
    const validation = PlantaPersonalSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed", issues: validation.error.issues };
    }
    
    try {
        const payload = {
            ...validation.data,
            createdAt: Timestamp.now(),
        };

        if (id) {
             const docRef = doc(db, 'planta-personal', id);
             await updateDoc(docRef, { ...payload, updatedAt: Timestamp.now() } as any);
             revalidatePath('/admin/planta-personal');
             return { success: true, id: docRef.id };
        }

        const identificacion = payload.identificacion?.trim();
        if (identificacion) {
             const existingQuery = query(collection(db, 'planta-personal'), where('identificacion', '==', identificacion));
             const existingDocs = await getDocs(existingQuery);
             if (!existingDocs.empty) {
                const docRef = existingDocs.docs[0].ref;
                await updateDoc(docRef, { ...payload, updatedAt: Timestamp.now() } as any);
                revalidatePath('/admin/planta-personal');
                return { success: true, id: docRef.id };
             }
        }
        
        const newDocRef = await addDoc(collection(db, 'planta-personal'), payload);
        revalidatePath('/admin/planta-personal');
        return { success: true, id: newDocRef.id };

    } catch (error: any) {
        return { success: false, error: `Failed to save personal data. Details: ${error.message}` };
    }
}

export async function importPlantaPersonal(data: PlantaPersonalData[]): Promise<{ success: boolean; error?: string; createdCount?: number; updatedCount?: number; }> {
    let createdCount = 0;
    let updatedCount = 0;
    const BATCH_SIZE = 499;

    try {
        const personalCollection = collection(db, 'planta-personal');
        const allDocsSnapshot = await getDocs(personalCollection);
        const existingIdentificaciones = new Map<string, string>();
        allDocsSnapshot.forEach(doc => {
            const docData = doc.data() as PlantaPersonalData;
            const identificacion = docData.identificacion;
            if (identificacion) {
                existingIdentificaciones.set(identificacion.trim().toLowerCase(), doc.id);
            }
        });

        for (let i = 0; i < data.length; i += BATCH_SIZE) {
            const batch = writeBatch(db);
            const chunk = data.slice(i, i + BATCH_SIZE);

            for (const record of chunk) {
                const validation = PlantaPersonalSchema.safeParse(record);
                if (!validation.success) {
                    console.warn("Skipping invalid record for import:", validation.error);
                    continue;
                }

                const payload = {
                    ...validation.data,
                };
                
                const identificacion = payload.identificacion?.trim().toLowerCase();
                if (!identificacion) {
                    console.warn("Skipping record without 'identificacion':", payload);
                    continue;
                }
                
                const existingDocId = existingIdentificaciones.get(identificacion);
                if (existingDocId) {
                    const docRef = doc(personalCollection, existingDocId);
                    batch.update(docRef, { ...payload, updatedAt: Timestamp.now() });
                    updatedCount++;
                } else {
                    const newDocRef = doc(personalCollection);
                    batch.set(newDocRef, { ...payload, createdAt: Timestamp.now() });
                    createdCount++;
                }
            }
            await batch.commit();
        }

        revalidatePath('/admin/planta-personal');
        return { success: true, createdCount, updatedCount };

    } catch (error: any) {
        console.error("Error importing personal data:", error);
        return { success: false, error: error.message };
    }
}


export async function getPlantaPersonalById(id: string): Promise<(PlantaPersonalData & { id: string }) | null> {
    if (!id) return null;
    try {
        const docRef = doc(db, 'planta-personal', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
            } as PlantaPersonalData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching personal data by ID:", error);
        return null;
    }
}

export async function updatePlantaPersonal(id: string, data: PlantaPersonalData): Promise<{ success: boolean; error?: string }> {
    const validation = PlantaPersonalSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    const docRef = doc(db, 'planta-personal', id);
    try {
        await updateDoc(docRef, {
            ...validation.data,
        } as any);
        revalidatePath('/admin/planta-personal');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deletePlantaPersonal(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'planta-personal', id);
        await deleteDoc(docRef);
        revalidatePath('/admin/planta-personal');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

  

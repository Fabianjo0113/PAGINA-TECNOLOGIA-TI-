
'use server';

import { db } from '@/lib/firebase';
import { ReembolsoGastoSchema, type ReembolsoGastoData } from '@/lib/schema';
import { collection, addDoc, doc, runTransaction, Timestamp, getDocs, query, orderBy, getDoc, updateDoc, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { toISOStringOrNull } from './utils';
import { getUserProfile } from './users';

export async function saveReembolsoGasto(data: ReembolsoGastoData): Promise<{ id?: string; consecutivo?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = ReembolsoGastoSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }

    const counterRef = doc(db, 'counters', 'reembolsosConsecutivo');
    let consecutivoFormatted = 'N/A';

    try {
        const newReembolsoId = await runTransaction(db, async (transaction) => {
            const counterSnap = await transaction.get(counterRef);
            let nextValue = 1;
            if (counterSnap.exists()) {
                nextValue = (counterSnap.data().currentValue || 0) + 1;
            }

            consecutivoFormatted = `REEM-${String(nextValue).padStart(5, '0')}`;
            
            const payload = {
                ...validation.data,
                consecutivo: consecutivoFormatted,
                estado: 'Pendiente' as const,
                createdAt: Timestamp.now(),
                fecha: Timestamp.fromDate(new Date(validation.data.fecha)),
            };

            const newReembolsoRef = doc(collection(db, 'reembolsos'));
            transaction.set(newReembolsoRef, payload);

            if (counterSnap.exists()) {
                transaction.update(counterRef, { currentValue: nextValue });
            } else {
                transaction.set(counterRef, { currentValue: nextValue });
            }
            return newReembolsoRef.id;
        });
        
        // Revalidate paths for financial modules
        revalidatePath('/financiera/reembolsos/historial');
        revalidatePath('/financiera/dashboard');
        
        return { id: newReembolsoId, consecutivo: consecutivoFormatted };
    } catch (error: any) {
        console.error("Error saving reimbursement:", error);
        return { error: `Failed to save reimbursement. Details: ${error.message}` };
    }
}

export async function getReembolsos(): Promise<(ReembolsoGastoData & { id: string })[]> {
    try {
        const collectionRef = collection(db, 'reembolsos');
        const q = query(collectionRef, orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);

        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fecha: toISOStringOrNull(data.fecha),
                createdAt: toISOStringOrNull(data.createdAt),
                fechaDecision: toISOStringOrNull(data.fechaDecision),
                fechaPago: toISOStringOrNull(data.fechaPago),
            } as ReembolsoGastoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching reimbursements:", error);
        return [];
    }
}


export async function getReembolso(id: string): Promise<(ReembolsoGastoData & { id: string }) | null> {
    try {
        const docRef = doc(db, 'reembolsos', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                fecha: toISOStringOrNull(data.fecha),
                createdAt: toISOStringOrNull(data.createdAt),
                fechaDecision: toISOStringOrNull(data.fechaDecision),
                fechaPago: toISOStringOrNull(data.fechaPago),
            } as ReembolsoGastoData & { id: string };
        } else {
            return null;
        }
    } catch (error) {
        console.error("Error fetching reimbursement by ID:", error);
        return null;
    }
}

export async function getReembolsosPendientes(): Promise<(ReembolsoGastoData & { id: string })[]> {
    try {
        const collectionRef = collection(db, 'reembolsos');
        const q = query(collectionRef, where('estado', '==', 'Pendiente'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);

        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fecha: toISOStringOrNull(data.fecha),
                createdAt: toISOStringOrNull(data.createdAt),
            } as ReembolsoGastoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching pending reimbursements:", error);
        return [];
    }
}

export async function gestionarReembolso(
    reembolsoId: string,
    decision: 'Aprobado' | 'Rechazado',
    approverId: string,
    motivo?: string
): Promise<{ success: boolean; error?: string }> {
    const docRef = doc(db, 'reembolsos', reembolsoId);
    try {
        const userProfile = await getUserProfile(approverId);
        if (!userProfile) {
            return { success: false, error: "Perfil del aprobador no encontrado." };
        }

        const payload: Partial<ReembolsoGastoData> = {
            estado: decision,
            fechaDecision: new Date(),
            aprobadorNombre: userProfile.displayName || userProfile.email,
        };

        if (decision === 'Rechazado') {
            payload.motivoRechazo = motivo || 'No especificado.';
        }

        await updateDoc(docRef, payload as any);

        revalidatePath('/financiera/reembolsos/historial');
        revalidatePath('/financiera/reembolsos/gestion');
        revalidatePath(`/financiera/reembolsos/${reembolsoId}`);

        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

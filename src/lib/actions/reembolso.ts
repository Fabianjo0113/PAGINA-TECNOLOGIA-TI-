
'use server';

import { db } from '@/lib/firebase';
import { ReembolsoGastoSchema, type ReembolsoGastoData } from '@/lib/schema';
import { collection, addDoc, doc, runTransaction, Timestamp } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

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
        revalidatePath('/financiera/reembolsos');
        
        return { id: newReembolsoId, consecutivo: consecutivoFormatted };
    } catch (error: any) {
        console.error("Error saving reimbursement:", error);
        return { error: `Failed to save reimbursement. Details: ${error.message}` };
    }
}

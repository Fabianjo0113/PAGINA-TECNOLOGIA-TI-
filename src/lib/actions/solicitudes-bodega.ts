
'use server';

import { db } from '@/lib/firebase';
import { SolicitudBodegaSchema, type SolicitudBodegaData } from '@/lib/schema';
import { collection, addDoc, doc, runTransaction, Timestamp, query, where, getDocs } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { toISOStringOrNull } from './utils';

export async function saveSolicitudBodega(data: Omit<SolicitudBodegaData, 'id' | 'estado' | 'fechaSolicitud'>): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = SolicitudBodegaSchema.omit({id: true, consecutivo: true, estado: true, fechaSolicitud: true, fechaDecision: true, aprobadoPor: true, observacionesAprobador: true }).safeParse(data);
    if (!validation.success) {
        console.error("Validation failed for SolicitudBodega:", validation.error.issues);
        return { success: false, error: "La validación de datos falló.", issues: validation.error.issues };
    }

    const counterRef = doc(db, 'counters', 'solicitudesBodegaConsecutivo');
    let consecutivoFormattedForToast = 'N/A';

    try {
        const newSolicitudId = await runTransaction(db, async (transaction) => {
            const counterSnap = await transaction.get(counterRef);
            let nextValue = 1;
            if (counterSnap.exists()) {
                nextValue = (counterSnap.data().currentValue || 0) + 1;
            }

            const consecutivo = `SOL-${String(nextValue).padStart(5, '0')}`;
            consecutivoFormattedForToast = consecutivo;
            
            const payload = {
                ...validation.data,
                consecutivo,
                estado: 'Pendiente' as const,
                fechaSolicitud: Timestamp.now(),
            };

            const newSolicitudRef = doc(collection(db, 'solicitudes_bodega'));
            transaction.set(newSolicitudRef, payload);

            if (counterSnap.exists()) {
                transaction.update(counterRef, { currentValue: nextValue });
            } else {
                transaction.set(counterRef, { currentValue: nextValue });
            }

            return newSolicitudRef.id;
        });

        revalidatePath('/bodega/mis-solicitudes');
        revalidatePath('/bodega/gestion');

        return { success: true, id: newSolicitudId };
    } catch (error: any) {
        console.error("Error saving solicitud de bodega:", error);
        return { success: false, error: `No se pudo guardar la solicitud. Detalles: ${error.message}` };
    }
}

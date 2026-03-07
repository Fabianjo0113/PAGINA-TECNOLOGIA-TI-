
'use server';

import { db } from '@/lib/firebase';
import { SolicitudBodegaSchema, type SolicitudBodegaData, type StockMovementData, SolicitudBodegaItemSchema } from '@/lib/schema';
import { collection, addDoc, doc, runTransaction, Timestamp, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { z, type ZodIssue } from 'zod';
import { toISOStringOrNull } from './utils';

export async function saveSolicitudBodega(data: Omit<SolicitudBodegaData, 'id' | 'estado' | 'fechaSolicitud'>): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[] }> {
    const SaveSolicitudSchema = z.object({
        solicitanteId: z.string(),
        solicitanteNombre: z.string(),
        regional: z.string(),
        centroCosto: z.string().optional(),
        observacionesSolicitante: z.string().optional(),
        items: z.array(SolicitudBodegaItemSchema).min(1, "Debe solicitar al menos un artículo."),
    });
    
    const validation = SaveSolicitudSchema.safeParse(data);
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


export async function getSolicitudesBodega(options?: { regional?: string; userId?: string }): Promise<(SolicitudBodegaData & { id: string })[]> {
    try {
        const collectionRef = collection(db, 'solicitudes_bodega');
        let q;
        if (options?.regional) {
            q = query(collectionRef, where('regional', '==', options.regional));
        } else if (options?.userId) {
            q = query(collectionRef, where('solicitanteId', '==', options.userId));
        } else {
            q = query(collectionRef);
        }
        
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => {
            const docData = doc.data();
            return {
                id: doc.id,
                ...docData,
                fechaSolicitud: toISOStringOrNull(docData.fechaSolicitud),
                fechaDecision: toISOStringOrNull(docData.fechaDecision),
            } as SolicitudBodegaData & { id: string };
        });

        data.sort((a, b) => new Date(b.fechaSolicitud as string).getTime() - new Date(a.fechaSolicitud as string).getTime());
        return data;

    } catch (error) {
        console.error("Error fetching solicitudes de bodega:", error);
        return [];
    }
}


export async function gestionarSolicitudBodega(
    solicitudId: string,
    aprobadorId: string,
    decision: 'Aprobada' | 'Rechazada',
    itemsAprobados: { itemId: string; cantidadAprobada: number }[],
    observacionesAprobador?: string
): Promise<{ success: boolean; error?: string }> {
    const solicitudRef = doc(db, 'solicitudes_bodega', solicitudId);

    try {
        await runTransaction(db, async (transaction) => {
            const solicitudDoc = await transaction.get(solicitudRef);
            if (!solicitudDoc.exists()) {
                throw new Error("La solicitud no existe.");
            }
            const solicitudData = solicitudDoc.data() as SolicitudBodegaData;

            if (solicitudData.estado !== 'Pendiente') {
                throw new Error("Esta solicitud ya ha sido procesada.");
            }

            if (decision === 'Aprobada') {
                for (const itemAprobado of itemsAprobados) {
                    if (itemAprobado.cantidadAprobada <= 0) continue; // Skip items not approved

                    const itemRef = doc(db, 'bodega_items', itemAprobado.itemId);
                    const itemDoc = await transaction.get(itemRef);

                    if (!itemDoc.exists()) {
                        throw new Error(`El artículo con ID ${itemAprobado.itemId} no fue encontrado.`);
                    }

                    const itemData = itemDoc.data();
                    const stockActual = itemData.stock || 0;
                    if (itemAprobado.cantidadAprobada > stockActual) {
                        throw new Error(`Stock insuficiente para "${itemData.nombre}". Solicitado: ${itemAprobado.cantidadAprobada}, Disponible: ${stockActual}.`);
                    }

                    // Update stock
                    transaction.update(itemRef, { stock: stockActual - itemAprobado.cantidadAprobada, lastUpdated: Timestamp.now() });
                    
                    // Create movement record
                    const movementRef = doc(collection(db, 'bodega_movements'));
                    const valorTotalMovimiento = itemAprobado.cantidadAprobada * (itemData.precioUnitario || 0);

                    transaction.set(movementRef, {
                        productId: itemAprobado.itemId,
                        type: 'out',
                        quantity: itemAprobado.cantidadAprobada,
                        date: Timestamp.now(),
                        observaciones: `Despacho para solicitud #${solicitudData.consecutivo} a ${solicitudData.solicitanteNombre}`,
                        bodegaId: solicitudData.regional,
                        responsable: aprobadorId,
                        valorTotal: valorTotalMovimiento,
                    });
                }
            }
            
            const updatedItems = solicitudData.items.map(item => {
                const itemAprobado = itemsAprobados.find(i => i.itemId === item.itemId);
                return {
                    ...item,
                    cantidadAprobada: itemAprobado?.cantidadAprobada ?? 0, // Default to 0 if not found
                };
            });

            transaction.update(solicitudRef, {
                estado: decision,
                fechaDecision: Timestamp.now(),
                aprobadoPor: aprobadorId,
                observacionesAprobador: observacionesAprobador || '',
                items: updatedItems
            });
        });

        revalidatePath('/bodega/gestion');
        revalidatePath('/bodega/mis-solicitudes');
        revalidatePath('/bodega');
        return { success: true };

    } catch (error: any) {
        console.error("Error gestionando solicitud:", error);
        return { success: false, error: error.message };
    }
}

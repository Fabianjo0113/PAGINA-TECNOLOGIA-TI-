

'use server';

import { db } from '@/lib/firebase';
import { MantenimientoProgramadoObjectSchema, type MantenimientoProgramadoData, type InventarioEquipoData, SaveMantenimientoProgramadoSchema } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, updateDoc, deleteDoc, writeBatch, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { getColombianHolidays } from '../holidays';
import { addMonths, getDay, addDays, isPast, differenceInDays, isValid } from 'date-fns';
import { nomenclatureData } from '../nomenclatura-data';
import { getInventarioEquipos } from './inventory';
import { toISOStringOrNull } from './utils';
import { saveTask } from './tasks';
import { getUsers } from './users';
import { prioritizeTask } from '@/ai/flows/prioritize-task-flow';


/**
 * Schedules the next maintenance for a given equipment.
 * It calculates a date 6 months from the provided base date and adjusts it to the next business day if it falls on a weekend or holiday.
 * The title is formatted as "[municipio] - [cargoAbreviado]".
 * @param {string} cargo - The full role/position name to be abbreviated.
 * @param {Date} baseDate - The date from which to calculate the next maintenance.
 * @param {string} municipio - The municipality where the maintenance should occur.
 * @returns {Promise<void>}
 */
export async function scheduleNextMaintenance(cargo: string, baseDate: Date, municipio: string) {
    let nextMaintenanceDate = addMonths(baseDate, 6);
    const year = nextMaintenanceDate.getFullYear();
    const holidays = getColombianHolidays(year);

    let isBusinessDay = false;
    while (!isBusinessDay) {
        const dayOfWeek = getDay(nextMaintenanceDate); // Sunday = 0, Saturday = 6
        const isHoliday = holidays.some(h => h.date.toDateString() === nextMaintenanceDate.toDateString());

        if (dayOfWeek === 0 || dayOfWeek === 6 || isHoliday) {
            nextMaintenanceDate = addDays(nextMaintenanceDate, 1);
        } else {
            isBusinessDay = true;
        }
    }
    
    // Find the abbreviated cargo name
    const cargoEntry = nomenclatureData.find(c => c.cargo.toUpperCase() === cargo.toUpperCase());
    const cargoAbreviado = cargoEntry ? cargoEntry.nom.replace(/-/g, '') : 'CARGO';

    const title = `${municipio} - ${cargoAbreviado}`;

    await saveMantenimientosBatch([{
        title: title,
        startDate: nextMaintenanceDate,
        endDate: nextMaintenanceDate,
        municipio: municipio,
        status: 'Pendiente',
        observaciones: 'Programado automáticamente por el sistema.'
    }]);
}


/**
 * Saves a batch of scheduled maintenance tasks to Firestore.
 * @param {Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>[]} tasks - An array of task objects to be saved.
 * @returns {Promise<{ success: boolean; error?: string; count?: number }>} An object indicating success, the number of tasks saved, or an error.
 */
export async function saveMantenimientosBatch(tasks: Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>[]): Promise<{ success: boolean; error?: string; count?: number }> {
    const batch = writeBatch(db);
    let count = 0;

    tasks.forEach(task => {
        const validation = SaveMantenimientoProgramadoSchema.safeParse(task);
        if (validation.success) {
            const docRef = doc(collection(db, 'maintenanceVisits'));
            batch.set(docRef, { ...validation.data, createdAt: Timestamp.now() });
            count++;
        } else {
            console.warn("Skipping invalid task data:", validation.error);
        }
    });

    try {
        await batch.commit();
        revalidatePath('/operaciones/cronograma-mantenimiento');
        revalidatePath('/operaciones/planeador');
        return { success: true, count };
    } catch (error: any) {
        console.error("Error saving maintenance batch:", error);
        return { success: false, error: error.message };
    }
}

/**
 * Saves a single scheduled maintenance visit to Firestore.
 * @param {Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>} task - The task object to be saved.
 * @returns {Promise<{ success: boolean; error?: string; id?: string; newVisit?: MantenimientoProgramadoData & { id: string } }>} An object indicating success and the new document ID, or an error.
 */
export async function saveMaintenanceVisit(task: Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>): Promise<{ success: boolean; error?: string; id?: string; newVisit?: MantenimientoProgramadoData & { id: string } }> {
    const validation = SaveMantenimientoProgramadoSchema.safeParse(task);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    try {
        const payload = {
            ...validation.data,
            createdAt: Timestamp.now(),
            startDate: validation.data.startDate ? Timestamp.fromDate(new Date(validation.data.startDate as string)) : null,
            endDate: validation.data.endDate ? Timestamp.fromDate(new Date(validation.data.endDate as string)) : null,
        };

        const docRef = await addDoc(collection(db, 'maintenanceVisits'), payload);
        
        revalidatePath('/operaciones/cronograma-mantenimiento');
        revalidatePath('/operaciones/planeador');

        const newVisitForClient: MantenimientoProgramadoData & { id: string } = {
            ...validation.data,
            id: docRef.id,
            createdAt: payload.createdAt.toDate().toISOString(),
            startDate: payload.startDate ? payload.startDate.toDate().toISOString() : undefined,
            endDate: payload.endDate ? payload.endDate.toDate().toISOString() : undefined,
        }

        return { success: true, id: docRef.id, newVisit: newVisitForClient };
    } catch (error: any) {
        console.error("Error saving scheduled maintenance:", error);
        return { success: false, error: error.message };
    }
}

/**
 * Retrieves all scheduled maintenance tasks from Firestore, sorted by date.
 * @returns {Promise<(MantenimientoProgramadoData & { id: string })[]>} A promise that resolves to an array of scheduled maintenance tasks.
 */
export async function getMantenimientosProgramados(): Promise<(MantenimientoProgramadoData & { id: string })[]> {
    try {
        const q = query(collection(db, 'maintenanceVisits'));
        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                startDate: toISOStringOrNull(data.startDate),
                endDate: toISOStringOrNull(data.endDate),
                createdAt: toISOStringOrNull(data.createdAt),
            } as unknown as MantenimientoProgramadoData & { id: string };
        });

        // Sort in code
        data.sort((a,b) => (a.startDate ? new Date(a.startDate).getTime() : 0) - (b.startDate ? new Date(b.startDate).getTime() : 0));
        return data;

    } catch (error) {
        console.error("Error fetching scheduled maintenances:", error);
        return [];
    }
}

/**
 * Updates a scheduled maintenance task in Firestore.
 * @param {string} id - The ID of the task to update.
 * @param {Partial<MantenimientoProgramadoData>} data - The partial data to update.
 * @returns {Promise<{ success: boolean, error?: string }>} An object indicating success or failure.
 */
export async function updateMantenimientoProgramado(id: string, data: Partial<MantenimientoProgramadoData>): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'maintenanceVisits', id);
        
        const payload: any = { ...data };
        if (data.startDate && !(data.startDate instanceof Timestamp)) {
            payload.startDate = Timestamp.fromDate(new Date(data.startDate));
        }
        if (data.endDate && !(data.endDate instanceof Timestamp)) {
            payload.endDate = Timestamp.fromDate(new Date(data.endDate));
        }

        await updateDoc(docRef, payload);
        revalidatePath('/operaciones/cronograma-mantenimiento');
        revalidatePath('/operaciones/planeador');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating scheduled maintenance:", error);
        return { success: false, error: error.message };
    }
}

/**
 * Deletes a scheduled maintenance task from Firestore.
 * @param {string} id - The ID of the task to delete.
 * @returns {Promise<{ success: boolean, error?: string }>} An object indicating success or failure.
 */
export async function deleteMaintenanceVisit(id: string): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'maintenanceVisits', id);
        await deleteDoc(docRef);
        revalidatePath('/operaciones/cronograma-mantenimiento');
        revalidatePath('/operaciones/planeador');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting scheduled maintenance:", error);
        return { success: false, error: error.message };
    }
}


/**
 * Checks for equipment with overdue preventive maintenance.
 * @returns {Promise<{ success: boolean; overdueItems: (InventarioEquipoData & { id: string })[]; error?: string; }>} An object with the list of overdue items.
 */
export async function checkOverdueMaintenance(): Promise<{ success: boolean; overdueItems: (InventarioEquipoData & { id: string })[]; error?: string; }> {
    const OVERDUE_DAYS = 180; // 6 months
    try {
        const allEquipment = await getInventarioEquipos();
        const now = new Date();
        
        const overdueItems = allEquipment.filter(equipo => {
            if (equipo.estado !== 'Activo' && equipo.estado !== 'ASIGNADO') {
                return false;
            }
            if (!equipo.ultimoEscaneo) {
                // If it has never been scanned, consider it overdue if it was created long ago
                const createdAt = equipo.createdAt ? new Date(equipo.createdAt as string) : new Date(0);
                return isValid(createdAt) && differenceInDays(now, createdAt) > OVERDUE_DAYS;
            }
            const lastScanDate = new Date(equipo.ultimoEscaneo);
            if (!isValid(lastScanDate)) return false;
            
            const daysSinceLastScan = differenceInDays(now, lastScanDate);
            return daysSinceLastScan > OVERDUE_DAYS;
        });

        return { success: true, overdueItems };
    } catch (error: any) {
        console.error("Error checking overdue maintenance:", error);
        return { success: false, overdueItems: [], error: error.message };
    }
}

export async function generateOverdueMaintenanceTasks(userId: string): Promise<{ success: boolean; count: number; error?: string }> {
    try {
        const { overdueItems } = await checkOverdueMaintenance();
        if (overdueItems.length === 0) {
            return { success: true, count: 0 };
        }

        const technicians = (await getUsers()).filter(u => u.role?.includes('tecnico'));
        let successfulCreations = 0;

        for (const item of overdueItems) {
            const aiResult = await prioritizeTask({
                title: `Mantenimiento Preventivo: ${item.nombreEquipo}`,
                description: `Mantenimiento programado para equipo con más de 180 días sin revisión. Asignado a ${item.usuarioAsignado}.`,
                taskType: 'MANTENIMIENTO',
                municipio: item.ubicacion || 'Desconocido',
                technicians: technicians.map(t => ({ id: t.id!, name: t.displayName || '', location: t.location || '', regional: t.regional || '' })),
            });
            
            const result = await saveTask({
                title: `Mantenimiento Preventivo: ${item.nombreEquipo}`,
                description: `Equipo con más de 180 días sin mantenimiento. Justificación IA: ${aiResult.reasoning}`,
                status: 'PENDIENTE',
                priority: aiResult.priority,
                assigneeId: aiResult.suggestedAssigneeId,
                assetId: item.id,
                reporterId: userId,
                taskType: 'MANTENIMIENTO',
                municipio: item.ubicacion || '',
                regional: item.regional || '',
            }, userId);

            if (result.success) {
                successfulCreations++;
            }
        }
        
        if (successfulCreations > 0) {
             revalidatePath('/operaciones/planeador');
        }

        return { success: true, count: successfulCreations };
    } catch (error: any) {
        console.error("Error generating overdue tasks:", error);
        return { success: false, error: error.message, count: 0 };
    }
}

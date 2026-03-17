

'use server';

import { db } from '@/lib/firebase';
import { InventarioEquipoSchema, PartialInventarioEquipoSchema, type InventarioEquipoData, StockMovementData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, Timestamp, orderBy, query, setDoc, updateDoc, where, limit, deleteDoc, writeBatch, getDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { scheduleNextMaintenance } from './maintenance-schedule';
import { getUserProfile, getUsers } from './users';
import { saveMovementToDB } from '../services/inventory-service';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { saveTask } from './tasks';
import { prioritizeTask } from '@/ai/flows/prioritize-task-flow';

// Helper to convert Firestore Timestamp or other date formats to an ISO string, or null.
const toISOStringOrNull = (date: any): string | null => {
    if (!date) return null;
    if (date instanceof Timestamp) return date.toDate().toISOString();
    if (date instanceof Date) return date.toISOString();
    if (typeof date === 'string' || typeof date === 'number') {
        const d = new Date(date);
        if (!isNaN(d.getTime())) return d.toISOString();
    }
    return null;
};


// Helper function to compare old and new data to find changes
function getChanges(oldData: Partial<InventarioEquipoData>, newData: Partial<InventarioEquipoData>): Record<string, { from: any; to: any }> {
    const changes: Record<string, { from: any; to: any }> = {};
    const allKeys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);

    allKeys.forEach(key => {
        const oldValue = oldData[key as keyof typeof oldData];
        const newValue = newData[key as keyof typeof newData];

        let changed = false;
        // Special handling for Timestamps or Date objects
        if (oldValue && typeof oldValue === 'object' && 'toDate' in oldValue && newValue && typeof newValue === 'object' && 'toDate' in newValue) {
            if (oldValue.toMillis() !== newValue.toMillis()) {
                changed = true;
            }
        } else if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
            changed = true;
        }

        if (changed) {
            changes[key] = { 
                from: oldValue === undefined ? null : oldValue, 
                to: newValue === undefined ? null : newValue 
            };
        }
    });

    return changes;
}

export async function saveInventarioEquipo(data: Omit<InventarioEquipoData, 'id'>, userId?: string): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[], message?: string }> {
  const validation = InventarioEquipoSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }
  
  try {
    const payload = { ...validation.data };
    
    const placa = payload.placa?.trim();
    if (!placa) {
        return { success: false, error: "La Placa es obligatoria." };
    }

    const docRef = doc(db, 'inventario', placa);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return { success: false, error: `Error! La placa ${placa} ya existe en el inventario.` };
    }
    
    // User logic: if state is 'EN BODEGA' and no user assigned, assign to 'BODEGA TI'
    if (payload.estado === 'EN BODEGA' && !payload.usuarioAsignado) {
        payload.usuarioAsignado = "BODEGA TI";
    }

    const dataToSave = {
      ...payload,
      nombreEquipo: payload.nombreEquipo || payload.nombre, // Fallback
      fechaCompra: (payload.fechaCompra && !isNaN(new Date(payload.fechaCompra).getTime())) ? Timestamp.fromDate(new Date(payload.fechaCompra)) : null,
      fechaGarantia: (payload.fechaGarantia && !isNaN(new Date(payload.fechaGarantia).getTime())) ? Timestamp.fromDate(new Date(payload.fechaGarantia)) : null,
      origen: payload.origen || 'Compra',
      precioCompra: payload.precioCompra || 0,
      createdAt: Timestamp.now(),
    };

    const batch = writeBatch(db);
    
    // 1. Save new equipment using 'placa' as ID
    batch.set(docRef, dataToSave);

    // 2. Create initial history record
    let actor = "Sistema";
    if (userId) {
        const userProfile = await getUserProfile(userId);
        actor = userProfile?.email || userId;
    }
    const historyRef = doc(collection(db, "historial"));
    const historyEntry = {
        id_activo: placa,
        fecha: Timestamp.now(),
        tipo_evento: "ALTA DE INVENTARIO",
        descripcion: `🟢 Ingreso inicial al sistema. Estado: ${payload.estado}.`,
        usuario_cambio: actor,
        cambios: {
            ...Object.fromEntries(Object.entries(payload).map(([key, value]) => [key, { from: null, to: value }]))
        }
    };
    batch.set(historyRef, historyEntry);

    await batch.commit();

    // Automatically create a 'Configuración Inicial' task for the new equipment
    try {
        const technicians = (await getUsers()).filter(u => u.role?.includes('tecnico'));
        
        // Use AI to suggest priority and assignee
        const aiResult = await prioritizeTask({
            title: `Configuración Inicial: ${payload.nombreEquipo}`,
            description: `Realizar la configuración inicial y alistamiento del nuevo equipo con placa ${payload.placa || 'N/A'}.`,
            taskType: 'CONFIGURACION INICIAL',
            municipio: payload.ubicacion || 'Desconocido',
            technicians: technicians.map(t => ({ id: t.id!, name: t.displayName || '', location: t.location || '', regional: t.regional || '' })),
        });

        // Save the new task
        await saveTask({
            title: `Configuración Inicial: ${payload.nombreEquipo}`,
            description: `Realizar la configuración inicial y alistamiento del nuevo equipo con placa ${payload.placa || 'N/A'}.\n\n**Justificación IA:** ${aiResult.reasoning}`,
            status: 'PENDIENTE',
            priority: aiResult.priority,
            assigneeId: aiResult.suggestedAssigneeId,
            assetId: docRef.id, // Link to the newly created asset
            reporterId: userId, // The user who added the equipment
            taskType: 'CONFIGURACION INICIAL',
            municipio: payload.ubicacion || '',
            regional: payload.regional || '',
        }, userId || 'system');
        
        console.log(`Automatic task created for new asset ${docRef.id}`);

    } catch (aiError) {
        console.error("Failed to create automatic 'Configuración Inicial' task:", aiError);
        // Do not fail the whole operation if the AI part fails.
    }

    if (dataToSave.fechaCompra) {
        await scheduleNextMaintenance(
            dataToSave.cargo || 'N/A',
            (dataToSave.fechaCompra as Timestamp).toDate(),
            dataToSave.ubicacion || 'No especificado'
        );
    }
    
    return { success: true, id: docRef.id };

  } catch (error: any) {
    console.error("Error saving inventory item: ", error);
    return { success: false, error: `Failed to save item. Details: ${error.message}` };
  }
}

export async function updateInventarioEquipo(
    id: string, 
    data: Partial<InventarioEquipoData>, 
    userId: string,
    historyDescription?: string,
    historyDetails?: Record<string, any>
): Promise<{ success: boolean; error?: string }> {
    if (!userId) {
        return { success: false, error: "User ID is required for logging history." };
    }
    const validation = PartialInventarioEquipoSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    
    const docRef = doc(db, 'inventario', id);
    try {
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
            return { success: false, error: 'El equipo no existe.' };
        }
        const oldData = docSnap.data() as InventarioEquipoData;

        const dataToUpdate: Record<string, any> = {};
        for (const key in validation.data) {
            if (Object.prototype.hasOwnProperty.call(validation.data, key)) {
                const value = validation.data[key as keyof typeof validation.data];
                 if (value === undefined) {
                  dataToUpdate[key] = null;
                } else if ((key === 'fechaCompra' || key === 'fechaGarantia') && value && !isNaN(new Date(value as any).getTime())) {
                    dataToUpdate[key] = Timestamp.fromDate(new Date(value as any));
                } else {
                    dataToUpdate[key] = value;
                }
            }
        }
        
        if (dataToUpdate.nombre) {
            dataToUpdate.nombreEquipo = dataToUpdate.nombre;
        }

        const batch = writeBatch(db);
        batch.update(docRef, dataToUpdate);
        
        let actor = "Sistema";
        if (userId) {
            const userProfile = await getUserProfile(userId);
            actor = userProfile?.email || userId;
        }

        const changes = getChanges(oldData, dataToUpdate);

        // Build a more descriptive history message
        const changeDescriptions = Object.entries(changes).map(([key, value]) => {
            const formatValue = (val: any) => {
                if (val === null || val === undefined) return 'vacío';
                if (val && typeof val === 'object' && 'toDate' in val) {
                    return `'${'' + format(val.toDate(), 'dd/MM/yyyy', { locale: es })}'`;
                }
                if (typeof val === 'object') return JSON.stringify(val);
                return `'${'' + String(val)}'`;
            };
            return `${key}: de ${formatValue(value.from)} a ${formatValue(value.to)}`;
        });
        
        let defaultDescription = `✏️ El activo fue actualizado.`;
        if (changeDescriptions.length > 0) {
            defaultDescription = `Cambios: ${changeDescriptions.join('; ')}.`;
        }

        const historyRef = doc(collection(db, "historial"));
        const historyEntry = {
            id_activo: id,
            fecha: Timestamp.now(),
            tipo_evento: historyDetails?.tipo_evento || 'EDICIÓN',
            descripcion: historyDescription || defaultDescription,
            usuario_cambio: actor,
            cambios: changes
        };
        batch.set(historyRef, historyEntry);

        await batch.commit();

        // After successful update, check if a critical task needs to be created
        if (data.estado && ['EN FALLA', 'REQUIERE REVISIÓN'].includes(data.estado.toUpperCase())) {
            try {
                const technicians = (await getUsers()).filter(u => u.role?.includes('tecnico'));
                const assetInfo = { ...oldData, ...data }; // Merged data for context

                const aiResult = await prioritizeTask({
                    title: `Atender equipo en estado crítico: ${assetInfo.nombreEquipo || 'N/A'}`,
                    description: `El equipo con serial ${assetInfo.serial || 'N/A'} (Placa: ${assetInfo.placa || 'N/A'}) fue marcado como "${data.estado}". Se requiere diagnóstico y acción inmediata.`,
                    taskType: 'REVISION',
                    municipio: assetInfo.ubicacion || 'Desconocido',
                    technicians: technicians.map(t => ({ id: t.id!, name: t.displayName || '', location: t.location || '', regional: t.regional || '' })),
                });

                await saveTask({
                    title: `Atender equipo: ${assetInfo.nombreEquipo || 'N/A'} (${data.estado})`,
                    description: `Equipo marcado como "${data.estado}".\n\n**Justificación de IA para prioridad:** ${aiResult.reasoning}`,
                    status: 'PENDIENTE',
                    priority: aiResult.priority,
                    assigneeId: aiResult.suggestedAssigneeId,
                    assetId: id,
                    reporterId: userId, // The user who made the change
                    taskType: 'REVISION',
                    municipio: assetInfo.ubicacion || '',
                    regional: assetInfo.regional || '',
                }, userId);
            } catch (aiError) {
                console.error("Failed to create automatic task via AI:", aiError);
                // We don't want to fail the main update operation if the AI part fails.
                // It's a non-critical side effect. In a real-world scenario,
                // this would be logged to an error monitoring service.
            }
        }

        return { success: true };
    } catch (error: any) {
        console.error("Error updating inventory item:", error);
        return { success: false, error: error.message };
    }
}


export async function deleteInventarioEquipo(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'inventario', id);
        await deleteDoc(docRef);
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting inventory item:", error);
        return { success: false, error: error.message };
    }
}

export async function deleteMultipleInventarioEquipos(ids: string[]): Promise<{ success: boolean; error?: string; deletedCount?: number }> {
    if (!ids || ids.length === 0) {
        return { success: false, error: 'No IDs provided' };
    }

    const batch = writeBatch(db);
    ids.forEach(id => {
        const docRef = doc(db, 'inventario', id);
        batch.delete(docRef);
    });

    try {
        await batch.commit();
        revalidatePath('/inventario');
        return { success: true, deletedCount: ids.length };
    } catch (error: any) {
        console.error("Error deleting multiple inventory items:", error);
        return { success: false, error: error.message };
    }
}

export async function updateMultipleInventarioEquipos(
  updates: { id: string; data: Partial<InventarioEquipoData> }[],
  userId: string
): Promise<{ success: boolean; error?: string; updatedCount?: number }> {
  if (!updates || updates.length === 0) {
    return { success: false, error: 'No se proporcionaron actualizaciones.' };
  }
  if (!userId) {
    return { success: false, error: 'Se requiere un ID de usuario para registrar el historial.' };
  }

  const actorProfile = await getUserProfile(userId);
  const actor = actorProfile?.email || userId;
  
  const BATCH_SIZE = 200; // Each update is 2 writes (main doc + history), batch limit is 500.

  try {
    let updatedCount = 0;
    for (let i = 0; i < updates.length; i += BATCH_SIZE) {
        const chunk = updates.slice(i, i + BATCH_SIZE);
        const batch = writeBatch(db);

        // Fetch old data for logging changes
        const oldDataSnaps = await Promise.all(chunk.map(update => getDoc(doc(db, 'inventario', update.id))));

        for (let j=0; j < chunk.length; j++) {
            const update = chunk[j];
            const oldDocSnap = oldDataSnaps[j];
            
            if (!oldDocSnap.exists()) {
                console.warn(`Document with ID ${update.id} not found, skipping.`);
                continue;
            }

            const oldData = oldDocSnap.data() as InventarioEquipoData;
            const changes = getChanges(oldData, update.data);

            const docRef = doc(db, 'inventario', update.id);
            batch.update(docRef, update.data);
            
            const historyRef = doc(collection(db, "historial"));
            const historyEntry = {
                id_activo: update.id,
                fecha: Timestamp.now(),
                tipo_evento: "ACTUALIZACIÓN MASIVA",
                descripcion: `El activo fue actualizado como parte de un lote.`,
                usuario_cambio: actor,
                cambios,
            };
            batch.set(historyRef, historyEntry);

            updatedCount++;
        }
        await batch.commit();
    }
    
    revalidatePath('/inventario');
    return { success: true, updatedCount };
  } catch (error: any) {
    console.error("Error en actualización masiva:", error);
    return { success: false, error: error.message };
  }
}

export async function importInventarioEquipos(data: InventarioEquipoData[]): Promise<{ success: boolean; error?: string; updatedCount?: number; skippedCount?: number; }> {
    let processedCount = 0;
    let skippedCount = 0;
    const BATCH_SIZE = 400; // Firebase allows up to 500 operations per batch

    try {
        const inventarioCollection = collection(db, 'inventario');

        for (let i = 0; i < data.length; i += BATCH_SIZE) {
            const batch = writeBatch(db);
            const chunk = data.slice(i, i + BATCH_SIZE);

            for (const record of chunk) {
                const validation = InventarioEquipoSchema.safeParse(record);
                if (!validation.success) {
                    console.warn("Skipping invalid record for import:", validation.error);
                    skippedCount++;
                    continue;
                }

                const payload = validation.data;
                
                const serial = payload.serial?.trim();
                const placa = payload.placa?.trim();
                
                let docId = '';
                if (placa) { // Prioritize placa for the document ID
                    docId = placa.replace(/[^a-zA-Z0-9-_]/g, '').trim();
                } else if (serial) {
                    docId = serial.replace(/[^a-zA-Z0-9-_]/g, '').trim();
                }
                
                if (!docId) {
                    console.warn("Skipping record without 'serial' or 'placa' for ID:", payload);
                    skippedCount++;
                    continue;
                }
                
                const dataToSave = {
                    ...payload,
                    fechaCompra: (payload.fechaCompra && !isNaN(new Date(payload.fechaCompra).getTime())) ? Timestamp.fromDate(new Date(payload.fechaCompra)) : null,
                    fechaGarantia: (payload.fechaGarantia && !isNaN(new Date(payload.fechaGarantia).getTime())) ? Timestamp.fromDate(new Date(payload.fechaGarantia)) : null,
                    updatedAt: Timestamp.now(),
                    createdAt: payload.createdAt || Timestamp.now(),
                };
                
                const docRef = doc(inventarioCollection, docId);
                batch.set(docRef, dataToSave, { merge: true });
                processedCount++;
            }
            await batch.commit();
        }

        return { success: true, updatedCount: processedCount, skippedCount };

    } catch (error: any) {
        console.error("Error importing inventory data:", error);
        return { success: false, error: error.message };
    }
}

export async function getProductsForInventoryAdmin(): Promise<(InventarioEquipoData & { id: string })[]> {
  try {
    const productsCollection = collection(db, 'products');
    const q = query(productsCollection, orderBy('nombre', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
      } as InventarioEquipoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching products for admin: ", error);
    return [];
  }
}

export async function findInventarioById(id: string): Promise<(InventarioEquipoData & { id: string }) | null> {
    if (!id) return null;
    try {
        const docRef = doc(db, 'inventario', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                 fechaCompra: toISOStringOrNull(data.fechaCompra),
                fechaGarantia: toISOStringOrNull(data.fechaGarantia),
                ultimoLogin: toISOStringOrNull(data.ultimoLogin),
                ultimoArranque: toISOStringOrNull(data.ultimoArranque),
                ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
                fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
            } as InventarioEquipoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching inventory item by ID:", error);
        return null;
    }
}

export async function findInventarioByIdentifier(identifier: string): Promise<(InventarioEquipoData & { id: string }) | null> {
    if (!identifier || identifier.trim() === '') {
        return null;
    }
    const searchTerm = identifier.trim();

    try {
        const inventarioCollection = collection(db, 'inventario');
        
        const queries = [
            query(inventarioCollection, where('serial', '==', searchTerm), limit(1)),
            query(inventarioCollection, where('placa', '==', searchTerm), limit(1)),
            query(inventarioCollection, where('servitag', '==', searchTerm), limit(1)),
        ];

        for (const q of queries) {
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                const docSnap = querySnapshot.docs[0];
                const data = docSnap.data();
                return {
                    id: docSnap.id,
                    ...data,
                    fechaCompra: toISOStringOrNull(data.fechaCompra),
                    fechaGarantia: toISOStringOrNull(data.fechaGarantia),
                    ultimoLogin: toISOStringOrNull(data.ultimoLogin),
                    ultimoArranque: toISOStringOrNull(data.ultimoArranque),
                    ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
                    fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
                } as InventarioEquipoData & { id: string };
            }
        }
        
        const docRefById = doc(db, 'inventario', searchTerm);
        const docSnapById = await getDoc(docRefById);
        if (docSnapById.exists()) {
             const data = docSnapById.data();
             return {
                id: docSnapById.id,
                ...data,
                fechaCompra: toISOStringOrNull(data.fechaCompra),
                fechaGarantia: toISOStringOrNull(data.fechaGarantia),
                ultimoLogin: toISOStringOrNull(data.ultimoLogin),
                ultimoArranque: toISOStringOrNull(data.ultimoArranque),
                ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
                fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
            } as InventarioEquipoData & { id: string };
        }


        return null;

    } catch (error) {
        console.error("Error finding inventory by identifier:", error);
        return null;
    }
}

export async function getInventarioEquipos(): Promise<(InventarioEquipoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'inventario');
    const q = query(collectionRef);
    let querySnapshot = await getDocs(q);

    // If the collection is empty, populate it with sample data.
    if (querySnapshot.empty) {
        console.log("Inventario vacío, añadiendo datos de ejemplo...");
        const sampleInventory = [
            {
                placa: "MUT-019917",
                serial: "MXL123456",
                tipo: "LAPTOP",
                nombreEquipo: "HP ProBook 440 G8",
                marca: "HP",
                modelo: "ProBook 440 G8",
                usuarioAsignado: "FABIAN JOSE CARBAL GONZALEZ",
                cedula: "123456789",
                email: "fcarbal@mutualser.org",
                regional: "Bolívar Norte",
                ubicacion: "CARTAGENA",
                area: "Gerencia de TI",
                discoDuro: "512GB SSD",
                processorType: "Intel Core i5",
                memoria: "16GB",
                sistemaOperativo: "Windows 11 Pro",
                estado: "ASIGNADO",
                createdAt: new Date(),
                dispositivosAdicionales: [
                    { tipo: 'Monitor', marca: 'Dell', modelo: 'P2419H', serial: 'MN-123', placa: 'P-MN-123' },
                    { tipo: 'Teclado', marca: 'Logitech', modelo: 'K120', serial: 'KB-456', placa: 'P-KB-456' },
                    { tipo: 'Mouse', marca: 'Logitech', modelo: 'M90', serial: 'MS-789', placa: 'P-MS-789' }
                ]
            },
            {
                placa: "MUT-020011",
                serial: "DELL-789XYZ",
                tipo: "ESCRITORIO",
                nombreEquipo: "Dell OptiPlex 7080",
                marca: "Dell",
                modelo: "OptiPlex 7080",
                usuarioAsignado: "USUARIO DE PRUEBA",
                cedula: "987654321",
                email: "prueba@mutualser.org",
                regional: "Atlántico",
                ubicacion: "BARRANQUILLA",
                area: "Operaciones",
                discoDuro: "1TB HDD",
                processorType: "Intel Core i7",
                memoria: "32GB",
                sistemaOperativo: "Windows 10 Pro",
                estado: "EN BODEGA",
                createdAt: new Date(),
                dispositivosAdicionales: []
            }
        ];
        
        const batch = writeBatch(db);
        sampleInventory.forEach(item => {
            const docId = item.placa; // Use placa as the ID for consistency
            const docRef = doc(db, "inventario", docId);
            batch.set(docRef, { ...item, createdAt: Timestamp.fromDate(item.createdAt) });
        });
        await batch.commit();

        querySnapshot = await getDocs(q);
        revalidatePath('/inventario');
    }

    const products = querySnapshot.docs.map(doc => {
      try {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            createdAt: toISOStringOrNull(data.createdAt),
            fechaCompra: toISOStringOrNull(data.fechaCompra),
            fechaGarantia: toISOStringOrNull(data.fechaGarantia),
            ultimoLogin: toISOStringOrNull(data.ultimoLogin),
            ultimoArranque: toISOStringOrNull(data.ultimoArranque),
            ultimoEscaneo: toISOStringOrNull(data.ultimoEscaneo),
            fechaInstalacion: toISOStringOrNull(data.fechaInstalacion),
          } as InventarioEquipoData & { id: string };
      } catch (e) {
          console.error(`Error processing inventory document ${'' + doc.id}:`, e);
          return null;
      }
    }).filter((item): item is InventarioEquipoData & { id: string } => item !== null);
    
    products.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
    });

    return products;
  } catch (error) {
    console.error("Error fetching inventory items: ", error);
    return [];
  }
}

export async function getInventarioEquiposByCedula(cedula: string): Promise<(InventarioEquipoData & { id: string })[]> {
    if (!cedula) return [];
    try {
        const q = query(collection(db, 'inventario'), where('cedula', '==', cedula.trim()));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
            } as InventarioEquipoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching inventory by cedula:", error);
        return [];
    }
}

export async function importStockMovements(movements: Omit<StockMovementData, 'id'>[]): Promise<{ success: boolean; error?: string, count?: number }> {
    const batch = writeBatch(db);
    
    for (const movement of movements) {
        const productRef = doc(db, 'inventario', movement.productId);
        const productSnap = await getDoc(productRef);

        if (!productSnap.exists()) {
            console.warn(`Product with ID ${movement.productId} not found. Skipping movement.`);
            continue;
        }

        const currentStock = productSnap.data().stock || 0;
        const newStock = movement.type === 'in' ? currentStock + movement.quantity : currentStock - movement.quantity;
        
        batch.update(productRef, { stock: newStock });

        const movementRef = doc(collection(db, 'stockMovements'));
        batch.set(movementRef, {
            ...movement,
            date: Timestamp.now(),
        });
    }

    try {
        await batch.commit();
        return { success: true, count: movements.length };
    } catch (error: any) {
        console.error("Error importing stock movements:", error);
        return { success: false, error: error.message };
    }
}

export async function getInventarioHistory(equipoId: string): Promise<any[]> {
    if (!equipoId) return [];
    try {
        const historyCollection = collection(db, 'historial');
        const q = query(historyCollection, where('id_activo', '==', equipoId));
        const querySnapshot = await getDocs(q);
        const history = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fecha: toISOStringOrNull(data.fecha),
            };
        });
        history.sort((a,b) => new Date(b.fecha as string).getTime() - new Date(a.fecha as string).getTime());
        return history;
    } catch (error) {
        console.error(`Error fetching history for item ${'' + equipoId}:`, error);
        return [];
    }
}

export async function getAllInventarioHistory(): Promise<any[]> {
    try {
        const historyCollection = collection(db, 'historial');
        const q = query(historyCollection, orderBy('fecha', 'desc'), limit(100)); // Get latest 100 entries
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fecha: toISOStringOrNull(data.fecha),
            };
        });
    } catch (error) {
        console.error(`Error fetching all history:`, error);
        return [];
    }
}

export async function findChildrenByParentId(parentId: string): Promise<(InventarioEquipoData & { id: string })[]> {
    if (!parentId) return [];
    try {
        const q = query(collection(db, 'inventario'), where('padreId', '==', parentId));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: toISOStringOrNull(data.createdAt),
                fechaCompra: toISOStringOrNull(data.fechaCompra),
                fechaGarantia: toISOStringOrNull(data.fechaGarantia),
            } as InventarioEquipoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching children by parent ID:", error);
        return [];
    }
}
export async function findInventarioBySerial(serial: string): Promise<(InventarioEquipoData & { id: string }) | null> {
    if (!serial) return null;
    try {
        const q = query(collection(db, 'inventario'), where('serial', '==', serial.trim()), limit(1));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            const docSnap = querySnapshot.docs[0];
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
            } as InventarioEquipoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error finding inventory by serial:", error);
        return null;
    }
}

export async function getStockMovementsForAsset(assetId: string): Promise<StockMovementData[]> {
    if (!assetId) return [];
    try {
        const q = query(collection(db, 'stockMovements'), where('assetId', '==', assetId), orderBy('date', 'desc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                date: toISOStringOrNull(data.date),
            } as StockMovementData;
        });
    } catch (error) {
        console.error(`Error fetching stock movements for asset ${assetId}:`, error);
        return [];
    }
}

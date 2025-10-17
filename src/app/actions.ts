

'use server';

import { db, auth } from '@/lib/firebase';
import { ActaDataSchema, type ActaData, EntregaRetiroActaDataSchema, type EntregaRetiroActaData, RemisionDataSchema, type RemisionData, ProductSchema, type ProductData, OrderSchema, type OrderData, UserProfileSchema, type UserProfileData, SatisfaccionMantenimientoSchema, type SatisfaccionMantenimientoData, MantenimientoProgramadoSchema, type MantenimientoProgramadoData, InformeTecnicoDataSchema, type InformeTecnicoData, ViaticosDataSchema, type ViaticosData, UserCourseProgressSchema, type UserCourseProgressData, TelepresenciaEventSchema, type TelepresenciaEventData, PrestamoEquipoDataSchema, type PrestamoEquipoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, setDoc, updateDoc, where, limit, deleteDoc, writeBatch, arrayUnion, WriteBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { storage } from '@/lib/firebase';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { addMonths, isPast, differenceInDays } from 'date-fns';
import { sendPasswordResetEmail } from 'firebase/auth';
import { createEvents } from 'ics';
    
export * from '@/lib/actions';
    
// New Inventory Actions
// The schema reference is corrected here from InformeTecnicoDataSchema to InformeTecnicoDataSchema
export async function saveInventarioEquipo(data: InformeTecnicoData): Promise<{ id?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = InformeTecnicoDataSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }
  
  try {
    const payload = {
      ...validation.data,
      createdAt: Timestamp.now(),
      fechaCompra: validation.data.fechaEntregaEquipo ? Timestamp.fromDate(new Date(validation.data.fechaEntregaEquipo)) : null,
      fechaGarantia: validation.data.fechaHoraEvento ? Timestamp.fromDate(new Date(validation.data.fechaHoraEvento)) : null,
    };
    
    const docRef = await addDoc(collection(db, 'inventario'), payload);
    revalidatePath('/inventario');
    return { id: docRef.id };
  } catch (error: any) {
    console.error("Error saving inventory item: ", error);
    return { error: `Failed to save item. Details: ${error.message}` };
  }
}

export async function getInventarioEquipos(): Promise<(InformeTecnicoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'inventario');
    const q = query(collectionRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
        fechaCompra: (data.fechaEntregaEquipo as Timestamp)?.toDate(),
        fechaGarantia: (data.fechaHoraEvento as Timestamp)?.toDate(),
      } as InformeTecnicoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching inventory items: ", error);
    return [];
  }
}

export async function findInventarioByCedula(cedula: string): Promise<(InformeTecnicoData & { id: string }) | null> {
  if (!cedula || cedula.trim() === '') {
      return null;
  }
  try {
      const inventarioCollection = collection(db, 'inventario');
      const q = query(
          inventarioCollection,
          where('documentoIdentidad', '==', cedula.trim()),
          orderBy('fechaCreacion', 'desc'),
          limit(1)
      );
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
          return null;
      }

      const docSnap = querySnapshot.docs[0];
      const data = docSnap.data();
      
      return {
          id: docSnap.id,
          ...data,
          fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
          // Add other date conversions if necessary
      } as InformeTecnicoData & { id: string };

  } catch (error) {
      console.error("Error fetching inventory by cedula: ", error);
      return null;
  }
}
    
export async function deleteInventarioEquipo(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'inventario', id);
        await deleteDoc(docRef);
        revalidatePath('/inventario');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting inventory item:", error);
        return { success: false, error: error.message };
    }
}

export async function importInventarioEquipos(data: any[]): Promise<{ success: boolean; error?: string; createdCount?: number; updatedCount?: number; }> {
    const batch = writeBatch(db);
    let createdCount = 0;
    let updatedCount = 0;

    const inventarioCollection = collection(db, 'inventario');
    const allDocsSnapshot = await getDocs(inventarioCollection);
    const existingSerials = new Map<string, { id: string }>();
    allDocsSnapshot.forEach(doc => {
        const serial = doc.data().serial;
        if (serial) {
            existingSerials.set(serial.trim().toLowerCase(), { id: doc.id });
        }
    });

    for (const record of data) {
        if (!record || typeof record !== 'object') {
            console.warn("Skipping invalid record for import (not an object):", record);
            continue;
        }

        const validation = InformeTecnicoDataSchema.safeParse(record);
        if (validation.success) {
            const payload = {
                ...validation.data,
                fechaCompra: validation.data.fechaEntregaEquipo ? Timestamp.fromDate(new Date(validation.data.fechaEntregaEquipo)) : null,
                fechaGarantia: validation.data.fechaHoraEvento ? Timestamp.fromDate(new Date(validation.data.fechaHoraEvento)) : null,
            };
            
            const serial = payload.serial?.trim().toLowerCase();

            if (serial && existingSerials.has(serial)) {
                const docId = existingSerials.get(serial)!.id;
                const docRef = doc(db, 'inventario', docId);
                batch.update(docRef, payload as any);
                updatedCount++;
            } else {
                const newDocRef = doc(collection(db, 'inventario'));
                batch.set(newDocRef, { ...payload, createdAt: Timestamp.now() });
                createdCount++;
            }
        } else {
            console.warn("Skipping invalid record for import:", validation.error);
        }
    }

    try {
        await batch.commit();
        revalidatePath('/inventario');
        return { success: true, createdCount, updatedCount };
    } catch (error: any) {
        console.error("Error importing inventory data:", error);
        return { success: false, error: error.message };
    }
}

export async function updateInventarioEquipo(id: string, data: any): Promise<{ success: boolean; error?: string }> {
    const validation = InformeTecnicoDataSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    const docRef = doc(db, 'inventario', id);
    try {
        await updateDoc(docRef, {
            ...validation.data,
            fechaCompra: validation.data.fechaEntregaEquipo ? Timestamp.fromDate(new Date(validation.data.fechaEntregaEquipo)) : null,
            fechaGarantia: validation.data.fechaHoraEvento ? Timestamp.fromDate(new Date(validation.data.fechaHoraEvento)) : null,
        } as any);
        revalidatePath('/inventario');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating inventory item:", error);
        return { success: false, error: error.message };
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
            fechaContrato: (data.fechaContrato as Timestamp)?.toDate(),
            fechaVencimiento: (data.fechaVencimiento as Timestamp)?.toDate(),
        } as PlantaPersonalData & { id: string };
    } catch (error) {
        console.error("Error finding personal by email:", error);
        return null;
    }
}

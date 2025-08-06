'use server';

import { db, auth } from '@/lib/firebase';
import { ActaDataSchema, type ActaData, EntregaRetiroActaDataSchema, type EntregaRetiroActaData, RemisionDataSchema, type RemisionData, ProductSchema, type ProductData, OrderSchema, type OrderData, InventarioEquipoSchema, type InventarioEquipoData, UserProfileSchema, type UserProfileData, ViaticosDataSchema, type ViaticosData, TelepresenciaEventSchema, type TelepresenciaEventData, TelepresenciaRoomEnum, MantenimientoProgramadoSchema, type MantenimientoProgramadoData, InformeTecnicoDataSchema, type InformeTecnicoData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, setDoc, updateDoc, where, limit, deleteDoc, writeBatch, arrayUnion } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { storage } from '@/lib/firebase';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { addMonths, isPast, differenceInDays, format, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { sendPasswordResetEmail } from 'firebase/auth';
import * as ics from 'ics';


export async function uploadPdfAndGetUrl(pdfDataUri: string, fileName: string): Promise<{ url?: string; error?: string }> {
  if (!pdfDataUri.startsWith('data:application/pdf;base64,')) {
    return { error: 'Invalid PDF data URI format.' };
  }

  try {
    const storageRef = ref(storage, `generated-pdfs/${fileName}`);
    
    // Upload the base64 string
    const snapshot = await uploadString(storageRef, pdfDataUri, 'data_url');
    
    // Get the public download URL
    const downloadUrl = await getDownloadURL(snapshot.ref);
    
    return { url: downloadUrl };
  } catch (error: any) {
    console.error("Error uploading PDF to Firebase Storage: ", error);
    return { error: `Failed to upload PDF. Details: ${error.message}` };
  }
}

export async function saveActa(data: ActaData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = ActaDataSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const validatedData = validation.data;
  const counterRef = doc(db, 'counters', 'actasConsecutivo');
  const inventarioCollection = collection(db, 'inventario');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newActaId = await runTransaction(db, async (transaction) => {
      // --- READ PHASE ---
      const counterSnap = await transaction.get(counterRef);
      
      const inventoryChecks = validatedData.equipos
        ?.filter(eq => (eq.tipo === 'ESCRITORIO' || eq.tipo === 'PORTATIL') && eq.serial)
        .map(eq => {
          const q = query(inventarioCollection, where('numeroSerie', '==', eq.serial));
          return getDocs(q); // getDocs can be used inside transactions for reads
        });

      const inventorySnapshots = await Promise.all(inventoryChecks || []);

      // --- VALIDATION & PREPARATION PHASE ---
      const newInventoryItems = [];
      let snapshotIndex = 0;
      for (const equipo of validatedData.equipos || []) {
        if ((equipo.tipo === 'ESCRITORIO' || equipo.tipo === 'PORTATIL') && equipo.serial) {
          const existingInventory = inventorySnapshots[snapshotIndex];
          snapshotIndex++;
          if (existingInventory.empty) {
            // Equipment does not exist, prepare to create it
            const newInventoryItem: Omit<InventarioEquipoData, 'id' | 'createdAt'> & {createdAt? : Date} = {
              nombreEquipo: `Equipo de ${validatedData.nombreUsuario}`,
              numeroSerie: equipo.serial,
              activoFijo: equipo.placa,
              modelo: equipo.modelo,
              tipoEquipo: equipo.tipo.toLowerCase(),
              responsable: validatedData.nombreUsuario,
              cedula: validatedData.cedula,
              cargo: validatedData.cargo,
              ubicacion: validatedData.sede,
              createdAt: new Date(), // This will be converted to Timestamp later
            };
            newInventoryItems.push(newInventoryItem);
          }
        }
      }

      // --- WRITE PHASE ---
      
      // 1. Create new inventory items if any
      for (const item of newInventoryItems) {
        const newInventarioRef = doc(collection(db, 'inventario'));
        transaction.set(newInventarioRef, { ...item, createdAt: Timestamp.now() });
      }

      // 2. Save the Acta
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = `ACTA-${String(nextConsecutivoValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const actaPayload = {
        ...validatedData,
        serials: (validatedData.equipos
          ?.map(eq => eq.serial?.trim())
          .filter((s): s is string => !!s && s.length > 0) || [])
          .map(s => s.toLowerCase()),
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
      };
      
      const newActaRef = doc(collection(db, 'actas'));
      transaction.set(newActaRef, actaPayload);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newActaRef.id;
    });

    revalidatePath('/actas');
    revalidatePath(`/actas/${newActaId}`);
    revalidatePath('/inventario');
    
    return { id: newActaId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving acta with transaction: ", error);
    
    let detailedErrorMessage = 'An unknown error occurred during the transaction.';
    if (error && typeof error === 'object' && 'code' in error) {
        const firebaseErrorCode = String((error as { code: string }).code);
        if (firebaseErrorCode === 'not-found' || firebaseErrorCode === '5') {
            detailedErrorMessage = 'Firestore resource not found (Code: 5). This could be due to incorrect paths, missing documents expected by the operation, or insufficient permissions making resources appear as not found. Please check Firestore security rules and ensure the Firestore API is correctly configured for your project.';
        } else if (firebaseErrorCode === 'permission-denied' || firebaseErrorCode === '7') {
             let rawErrorDetails = '';
            try {
                rawErrorDetails = JSON.stringify(error, Object.getOwnPropertyNames(error));
            } catch (e) {
                rawErrorDetails = 'Could not stringify raw error object.';
            }
            detailedErrorMessage = `Firestore permission denied (Code: 7). This strongly indicates that the server-side execution of this action is not recognized as authenticated by Firestore, or your Firestore security rules are too restrictive. Please double-check your Firestore security rules. Raw error properties: ${rawErrorDetails}`;
        } else if (error instanceof Error) {
            detailedErrorMessage = `${error.message} (Code: ${firebaseErrorCode})`;
        } else if (typeof error.toString === 'function') {
            detailedErrorMessage = `${error.toString()} (Code: ${firebaseErrorCode})`;
        }
    } else if (error instanceof Error) {
        detailedErrorMessage = error.message;
    }
    
    return { error: `Failed to save acta. Details: ${detailedErrorMessage}` };
  }
}

export async function getActas(): Promise<(ActaData & { id: string })[]> {
  try {
    const actasCollection = collection(db, 'actas');
    const q = query(actasCollection, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    const actas = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        fechaMantenimiento: (data.fechaMantenimiento as Timestamp)?.toDate(),
      } as ActaData & { id: string };
    });
    return actas;
  } catch (error) {
    console.error("Error fetching actas: ", error);
    return [];
  }
}

export async function getActa(id: string): Promise<(ActaData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'actas', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        fechaMantenimiento: (data.fechaMantenimiento as Timestamp)?.toDate(),
      } as ActaData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching acta: ", error);
    return null;
  }
}

export async function findLatestActaBySerial(serial: string): Promise<(ActaData & { id: string }) | null> {
  if (!serial || serial.trim() === '') {
    return null;
  }
  try {
    const actasCollection = collection(db, 'actas');
    // The query now only filters by the serial, which is more robust
    // and doesn't require a special composite index in Firestore.
    const q = query(
      actasCollection,
      where('serials', 'array-contains', serial.trim().toLowerCase())
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    // Since the query can return multiple actas, we sort them here in the code
    // to find the most recent one based on its creation date.
    const actas = querySnapshot.docs
      .map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
          fechaMantenimiento: (data.fechaMantenimiento as Timestamp)?.toDate(),
        } as ActaData & { id: string };
      })
      .sort((a, b) => {
        // Defensively get time to avoid errors if fechaCreacion is missing
        const timeA = a.fechaCreacion?.getTime() ?? 0;
        const timeB = b.fechaCreacion?.getTime() ?? 0;
        return timeB - timeA; // Sort descending (newest first)
      });
    
    // The first element after sorting is the most recent one.
    return actas[0];

  } catch (error) {
    console.error("Error fetching acta by serial: ", error);
    return null;
  }
}

export async function saveEntregaRetiroActa(data: EntregaRetiroActaData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = EntregaRetiroActaDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for EntregaRetiroActa:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'actasEntregaRetiroConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newActaId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = `AER-${String(nextConsecutivoValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const actaPayload = {
        ...validation.data,
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
      };

      const { id: schemaId, ...payloadToSave } = actaPayload;

      const newActaRef = doc(collection(db, 'actasEntregaRetiro'));
      transaction.set(newActaRef, payloadToSave);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newActaRef.id;
    });

    revalidatePath('/'); 
    revalidatePath('/actas-entrega-retiro');
    revalidatePath(`/actas-entrega-retiro/${newActaId}`);
    return { id: newActaId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving Entrega/Retiro acta with transaction: ", error);
    let detailedErrorMessage = 'An unknown error occurred during the transaction for Entrega/Retiro acta.';
    if (error && typeof error === 'object' && 'code' in error) {
        const firebaseErrorCode = String((error as { code: string }).code);
         if (firebaseErrorCode === 'not-found' || firebaseErrorCode === '5') {
            detailedErrorMessage = 'Firestore resource not found (Code: 5) for Entrega/Retiro acta. Check paths, documents, and permissions.';
        } else if (firebaseErrorCode === 'permission-denied' || firebaseErrorCode === '7') {
             let rawErrorDetails = '';
            try {
                rawErrorDetails = JSON.stringify(error, Object.getOwnPropertyNames(error));
            } catch (e) {
                rawErrorDetails = 'Could not stringify raw error object.';
            }
            detailedErrorMessage = `Firestore permission denied (Code: 7) for Entrega/Retiro acta. Check security rules. Raw error: ${rawErrorDetails}`;
        } else if (error instanceof Error) {
            detailedErrorMessage = `${error.message} (Code: ${firebaseErrorCode})`;
        } else if (typeof error.toString === 'function') {
            detailedErrorMessage = `${error.toString()} (Code: ${firebaseErrorCode})`;
        }
    } else if (error instanceof Error) {
        detailedErrorMessage = error.message;
    }
    return { error: `Failed to save Entrega/Retiro acta. Details: ${detailedErrorMessage}` };
  }
}

export async function getEntregaRetiroActas(): Promise<(EntregaRetiroActaData & { id: string })[]> {
  try {
    const actasCollection = collection(db, 'actasEntregaRetiro');
    const q = query(actasCollection, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    const actas = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
      } as EntregaRetiroActaData & { id: string };
    });
    return actas;
  } catch (error) {
    console.error("Error fetching Entrega/Retiro actas: ", error);
    return [];
  }
}

export async function getEntregaRetiroActa(id: string): Promise<(EntregaRetiroActaData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'actasEntregaRetiro', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
      } as EntregaRetiroActaData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching Entrega/Retiro acta: ", error);
    return null;
  }
}

export async function updateEntregaRetiroActa(id: string, data: EntregaRetiroActaData): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
  const validation = EntregaRetiroActaDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for updating EntregaRetiroActa:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'actasEntregaRetiro', id);
  
  try {
    const { id: schemaId, consecutivo, fechaCreacion, ...payloadToUpdate } = validation.data;
    await updateDoc(docRef, payloadToUpdate as any); // Use 'as any' to bypass strict type checks on the payload if necessary

    revalidatePath('/actas-entrega-retiro');
    revalidatePath(`/actas-entrega-retiro/${id}`);
    revalidatePath(`/actas-entrega-retiro/${id}/edit`);

    return { success: true };
  } catch (error: any) {
    console.error("Error updating Entrega/Retiro acta: ", error);
    let detailedErrorMessage = 'An unknown error occurred during the update.';
    if (error instanceof Error) {
        detailedErrorMessage = error.message;
    }
    return { error: `Failed to update acta. Details: ${detailedErrorMessage}` };
  }
}


export async function saveRemision(data: RemisionData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = RemisionDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for Remision:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'remisionesConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newRemisionId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = `REM-${String(nextConsecutivoValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const remisionPayload = {
        ...validation.data,
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
        fechaSolicitud: validation.data.fechaSolicitud ? Timestamp.fromDate(validation.data.fechaSolicitud) : Timestamp.now(),
      };

      const newRemisionRef = doc(collection(db, 'remisiones'));
      transaction.set(newRemisionRef, remisionPayload);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newRemisionRef.id;
    });

    revalidatePath('/remisiones/historial');
    revalidatePath(`/remisiones/${newRemisionId}`);
    return { id: newRemisionId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving remision with transaction: ", error);
    let detailedErrorMessage = 'An unknown error occurred during the transaction for remision.';
     if (error instanceof Error) {
        detailedErrorMessage = error.message;
    }
    return { error: `Failed to save remision. Details: ${detailedErrorMessage}` };
  }
}


export async function getRemisiones(): Promise<(RemisionData & { id: string })[]> {
  try {
    const remisionesCollection = collection(db, 'remisiones');
    const q = query(remisionesCollection, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    const remisiones = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        fechaSolicitud: (data.fechaSolicitud as Timestamp)?.toDate(),
      } as RemisionData & { id: string };
    });
    return remisiones;
  } catch (error) {
    console.error("Error fetching remisiones: ", error);
    return [];
  }
}

export async function getRemision(id: string): Promise<(RemisionData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'remisiones', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        fechaSolicitud: (data.fechaSolicitud as Timestamp)?.toDate(),
      } as RemisionData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching remision: ", error);
    return null;
  }
}

export async function updateRemision(id: string, data: RemisionData): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
  const validation = RemisionDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for updating Remision:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'remisiones', id);
  
  try {
    // Exclude fields that should not be updated directly
    const { id: schemaId, consecutivo, fechaCreacion, ...payloadToUpdate } = validation.data;
    
    // Convert Date objects back to Timestamps
    const finalPayload = {
      ...payloadToUpdate,
      fechaSolicitud: payloadToUpdate.fechaSolicitud ? Timestamp.fromDate(payloadToUpdate.fechaSolicitud) : Timestamp.now(),
    };
    
    await updateDoc(docRef, finalPayload as any);

    revalidatePath('/remisiones/historial');
    revalidatePath(`/remisiones/${id}`);
    revalidatePath(`/remisiones/${id}/edit`);

    return { success: true };
  } catch (error: any) {
    console.error("Error updating remision: ", error);
    let detailedErrorMessage = 'An unknown error occurred during the update.';
    if (error instanceof Error) {
        detailedErrorMessage = error.message;
    }
    return { error: `Failed to update remision. Details: ${detailedErrorMessage}` };
  }
}

// e-lab Product Actions

export async function getProducts(): Promise<(ProductData & { id: string })[]> {
  try {
    const productsCollection = collection(db, 'products');
    const q = query(productsCollection, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as ProductData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching products: ", error);
    return [];
  }
}

export async function getProduct(id: string): Promise<(ProductData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'products', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as ProductData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching product: ", error);
    return null;
  }
}

export async function saveProduct(data: ProductData): Promise<{ id?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = ProductSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  try {
    const productsCollection = collection(db, 'products');
    const productPayload = {
      ...validation.data,
      createdAt: Timestamp.now(),
    };
    const docRef = await addDoc(productsCollection, productPayload);
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    return { id: docRef.id };
  } catch (error: any) {
    console.error("Error saving product: ", error);
    return { error: `Failed to save product. Details: ${error.message}` };
  }
}

export async function updateProduct(id: string, data: ProductData): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
  const validation = ProductSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'products', id);
  try {
    const { id: schemaId, createdAt, ...payloadToUpdate } = validation.data;
    await updateDoc(docRef, payloadToUpdate as any);

    revalidatePath('/admin/elab/products');
    revalidatePath(`/admin/elab/products/${id}/edit`);
    revalidatePath('/elab');
    return { success: true };
  } catch (error: any) {
    console.error("Error updating product: ", error);
    return { error: `Failed to update product. Details: ${error.message}` };
  }
}

export async function deleteProduct(id: string): Promise<{ success?: boolean; error?: string; }> {
  if (!id) {
    return { error: "Product ID is required." };
  }
  try {
    const docRef = doc(db, 'products', id);
    await deleteDoc(docRef);
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting product: ", error);
    return { error: `Failed to delete product. Details: ${error.message}` };
  }
}

export async function importProducts(items: ProductData[]): Promise<{ success?: boolean; error?: string; importCount?: number, updateCount?: number }> {
  const batch = writeBatch(db);
  let importCount = 0;
  let updateCount = 0;

  const productsCollection = collection(db, 'products');

  for (const item of items) {
    const validation = ProductSchema.safeParse(item);
    if (!validation.success) {
      console.error("Validation failed for product:", item, validation.error.issues);
      const errorMessage = validation.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ');
      return { error: `La validación falló para un producto. Detalles: ${errorMessage}` };
    }
    
    const { id, ...payloadData } = validation.data;
    
    // Use product name as the unique key for checking existence
    if (!payloadData.name || payloadData.name.trim() === '') {
        continue; // Skip products without a name
    }

    const q = query(productsCollection, where('name', '==', payloadData.name.trim()), limit(1));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        // No existing product found, create a new one
        const newDocRef = doc(productsCollection);
        batch.set(newDocRef, { ...payloadData, createdAt: Timestamp.now() });
        importCount++;
    } else {
        // Existing product found, update it
        const existingDocRef = querySnapshot.docs[0].ref;
        const { createdAt, ...updatePayload } = payloadData;
        batch.update(existingDocRef, updatePayload);
        updateCount++;
    }
  }

  try {
    await batch.commit();
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    return { success: true, importCount, updateCount };
  } catch (error: any) {
    console.error("Error importing products in batch: ", error);
    return { error: `Failed to import products. Details: ${error.message}` };
  }
}


// e-lab Order Actions
export async function saveOrder(data: OrderData): Promise<{ id?: string; orderNumber?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = OrderSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  // Check if zonaticCaseNumber already exists
  const ordersCollection = collection(db, 'orders');
  const q = query(ordersCollection, where('zonaticCaseNumber', '==', validation.data.zonaticCaseNumber.trim()), limit(1));
  const existingOrderSnapshot = await getDocs(q);
  if (!existingOrderSnapshot.empty) {
    return { error: `El número de caso Zonatic "${validation.data.zonaticCaseNumber}" ya ha sido utilizado.` };
  }

  const counterRef = doc(db, 'counters', 'ordersConsecutivo');
  let orderNumberFormatted = 'N/A';

  try {
    const newOrderId = await runTransaction(db, async (transaction) => {
      // --- READ PHASE ---
      // All reads must happen before any writes.
      const counterSnap = await transaction.get(counterRef);

      const productRefs = validation.data.items.map(item => doc(db, 'products', item.id));
      const productSnaps = await Promise.all(productRefs.map(ref => transaction.get(ref)));
      
      // --- VALIDATION & PREPARATION PHASE ---
      // Now that all reads are done, we can prepare the data for writing.
      
      // 1. Calculate the next order number
      let nextOrderValue = 1;
      if (counterSnap.exists()) {
        nextOrderValue = (counterSnap.data().currentValue || 0) + 1;
      }
      orderNumberFormatted = `ORD-${String(nextOrderValue).padStart(6, '0')}`;
      
      // 2. Validate stock for all items
      for (let i = 0; i < productSnaps.length; i++) {
        const productSnap = productSnaps[i];
        const item = validation.data.items[i];

        if (!productSnap.exists()) {
          throw new Error(`Producto con ID ${item.id} no encontrado.`);
        }
        
        const currentStock = productSnap.data().stock;
        if (currentStock < item.quantity) {
          throw new Error(`Stock insuficiente para el producto ${item.name}.`);
        }
      }

      // --- WRITE PHASE ---
      // With all reads and validation complete, we can now perform all writes.

      // 1. Write the new order document
      const orderPayload = {
        ...validation.data,
        orderNumber: orderNumberFormatted,
        createdAt: Timestamp.now(),
      };
      const newOrderRef = doc(collection(db, 'orders'));
      transaction.set(newOrderRef, orderPayload);
      
      // 2. Update the order counter
      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextOrderValue });
      } else {
        transaction.set(counterRef, { currentValue: nextOrderValue });
      }
      
      // 3. Update the stock for each product
      for (let i = 0; i < productSnaps.length; i++) {
        const productSnap = productSnaps[i];
        const item = validation.data.items[i];
        const newStock = productSnap.data().stock - item.quantity;
        transaction.update(productSnap.ref, { stock: newStock });
      }
      
      return newOrderRef.id;
    });

    revalidatePath('/elab');
    revalidatePath('/admin/elab/products');
    revalidatePath('/admin/elab/orders');
    
    return { id: newOrderId, orderNumber: orderNumberFormatted };

  } catch (error: any) {
    console.error("Error saving order with transaction: ", error);
    return { error: `Failed to save order. Details: ${error.message}` };
  }
}

export async function getOrders(): Promise<(OrderData & { id: string })[]> {
  try {
    const ordersCollection = collection(db, 'orders');
    const q = query(ordersCollection, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as OrderData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching orders: ", error);
    return [];
  }
}

export async function getOrder(id: string): Promise<(OrderData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'orders', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as OrderData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching order: ", error);
    return null;
  }
}

export async function updateOrderStatus(
  id: string, 
  status: OrderData['status'], 
  dispatcher: { name: string, cedula: string },
  reason?: string
): Promise<{ success: boolean; error?: string; remisionId?: string }> {
    const validation = OrderSchema.shape.status.safeParse(status);
    if (!validation.success) {
        return { success: false, error: `Invalid status: ${status}` };
    }

    const docRef = doc(db, 'orders', id);
    try {
        const orderSnap = await getDoc(docRef);
        if (!orderSnap.exists()) {
            return { success: false, error: 'Order not found.' };
        }
        const orderData = orderSnap.data() as OrderData;

        // Create and save remision if status is 'shipped'
        if (status === 'shipped') {
            const remisionData: RemisionData = {
                fechaSolicitud: new Date(),
                origen: 'CONCEPCION CARTAGENA',
                destino: `${orderData.shippingAddress.address}, ${orderData.shippingAddress.city}, ${orderData.shippingAddress.department}`,
                tiposItems: { equipos: true, facturas: false, otros: false },
                elementos: orderData.items.map(item => ({
                    descripcion: item.name,
                    cantidad: item.quantity,
                    serial: `Pedido #${orderData.orderNumber}`
                })),
                observaciones: `Remisión generada automáticamente para el pedido #${orderData.orderNumber}. Caso Zonatic: ${orderData.zonaticCaseNumber}.`,
                recibeNombre: orderData.shippingAddress.fullName,
                recibeCC: orderData.shippingAddress.cedula,
                entregaNombre: dispatcher.name,
                entregaCC: dispatcher.cedula,
            };
            
            const remisionResult = await saveRemision(remisionData);
            if (remisionResult.error || !remisionResult.id) {
                return { success: false, error: `Failed to create remision: ${remisionResult.error}` };
            }
            
            // Now update the order status
            await updateDoc(docRef, { status: status } as any);
            revalidatePath('/admin/elab/orders');
            revalidatePath(`/admin/elab/orders/${id}`);
            return { success: true, remisionId: remisionResult.id };
        }

        // Handle other statuses (cancelled, etc.)
        const updatePayload: { status: OrderData['status'], cancellationReason?: string } = { status };
        if (status === 'cancelled') {
            updatePayload.cancellationReason = reason || 'No se especificó un motivo.';
        }
        await updateDoc(docRef, updatePayload as any);

        revalidatePath('/admin/elab/orders');
        revalidatePath(`/admin/elab/orders/${id}`);
        return { success: true };

    } catch (error: any) {
        console.error("Error updating order status: ", error);
        return { success: false, error: `Failed to update order status. Details: ${error.message}` };
    }
}


// Notification count functions

export async function getPendingOrdersCount(): Promise<number> {
  try {
    const ordersCollection = collection(db, 'orders');
    const q = query(ordersCollection, where('status', '==', 'pending'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching pending orders count: ", error);
    return 0;
  }
}

export async function getUpcomingMaintenanceCount(): Promise<number> {
  try {
    const actas = await getActas();
    const now = new Date();
    const upcoming = actas.filter(acta => {
      if (!acta.fechaCreacion) return false;
      const proximoMantenimiento = addMonths(new Date(acta.fechaCreacion), 6);
      return isPast(proximoMantenimiento) || differenceInDays(proximoMantenimiento, now) <= 30;
    });
    return upcoming.length;
  } catch (error) {
    console.error("Error fetching upcoming maintenance count: ", error);
    return 0;
  }
}

export async function getTotalRemisionesCount(): Promise<number> {
  try {
    const remisionesCollection = collection(db, 'remisiones');
    const querySnapshot = await getDocs(remisionesCollection);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching remisiones count: ", error);
    return 0;
  }
}

export async function getTotalEntregaRetiroCount(): Promise<number> {
  try {
    const actasCollection = collection(db, 'actasEntregaRetiro');
    const querySnapshot = await getDocs(actasCollection);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching entrega/retiro actas count: ", error);
    return 0;
  }
}

// New Inventory Actions

export async function saveInventarioEquipo(data: InventarioEquipoData): Promise<{ id?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = InventarioEquipoSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }
  
  try {
    const payload = {
      ...validation.data,
      createdAt: Timestamp.now(),
      fechaCompra: validation.data.fechaCompra ? Timestamp.fromDate(new Date(validation.data.fechaCompra)) : null,
      fechaGarantia: validation.data.fechaGarantia ? Timestamp.fromDate(new Date(validation.data.fechaGarantia)) : null,
    };
    
    const docRef = await addDoc(collection(db, 'inventario'), payload);
    revalidatePath('/inventario');
    return { id: docRef.id };
  } catch (error: any) {
    console.error("Error saving inventory item: ", error);
    return { error: `Failed to save item. Details: ${error.message}` };
  }
}

export async function getInventarioEquipos(): Promise<(InventarioEquipoData & { id: string })[]> {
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
        fechaCompra: (data.fechaCompra as Timestamp)?.toDate(),
        fechaGarantia: (data.fechaGarantia as Timestamp)?.toDate(),
      } as InventarioEquipoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching inventory items: ", error);
    return [];
  }
}

export async function getInventarioEquipo(id: string): Promise<(InventarioEquipoData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'inventario', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
        fechaCompra: (data.fechaCompra as Timestamp)?.toDate(),
        fechaGarantia: (data.fechaGarantia as Timestamp)?.toDate(),
      } as InventarioEquipoData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching inventory item: ", error);
    return null;
  }
}

export async function updateInventarioEquipo(id: string, data: InventarioEquipoData): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
  const validation = InventarioEquipoSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'inventario', id);
  try {
    const { id: schemaId, createdAt, ...payloadToUpdate } = validation.data;
    
    const payload = {
      ...payloadToUpdate,
      fechaCompra: payloadToUpdate.fechaCompra ? Timestamp.fromDate(new Date(payloadToUpdate.fechaCompra)) : null,
      fechaGarantia: payloadToUpdate.fechaGarantia ? Timestamp.fromDate(new Date(payloadToUpdate.fechaGarantia)) : null,
    };
    
    await updateDoc(docRef, payload as any);

    revalidatePath('/inventario');
    revalidatePath(`/inventario/${id}`);
    revalidatePath(`/inventario/${id}/edit`);

    return { success: true };
  } catch (error: any) {
    console.error("Error updating inventory item: ", error);
    return { error: `Failed to update item. Details: ${error.message}` };
  }
}

export async function findInventarioByCedula(cedula: string): Promise<Partial<InventarioEquipoData> | null> {
  if (!cedula || cedula.trim() === '') {
    return null;
  }
  try {
    const inventarioCollection = collection(db, 'inventario');
    const q = query(
      inventarioCollection,
      where('cedula', '==', cedula.trim()),
      limit(1)
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    const doc = querySnapshot.docs[0];
    const data = doc.data() as InventarioEquipoData;

    // Return only the fields needed for the form
    return {
      regional: data.regional,
      ubicacion: data.ubicacion,
      responsable: data.responsable,
      cargo: data.cargo,
      dependencia: data.dependencia,
    };

  } catch (error) {
    console.error("Error fetching inventory by cedula: ", error);
    return null;
  }
}

export async function findInventarioBySerial(serial: string): Promise<(InventarioEquipoData & { id: string }) | null> {
  if (!serial || serial.trim() === '') {
    return null;
  }
  try {
    const inventarioCollection = collection(db, 'inventario');
    const q = query(
      inventarioCollection,
      where('numeroSerie', '==', serial.trim()),
      limit(1)
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }
    
    const docData = querySnapshot.docs[0];
    const data = docData.data();
    
    return {
      id: docData.id,
      ...data,
      createdAt: (data.createdAt as Timestamp)?.toDate(),
      fechaCompra: (data.fechaCompra as Timestamp)?.toDate(),
      fechaGarantia: (data.fechaGarantia as Timestamp)?.toDate(),
    } as InventarioEquipoData & { id: string };

  } catch (error) {
    console.error("Error fetching inventory by serial: ", error);
    return null;
  }
}


export async function importInventarioEquipos(items: InventarioEquipoData[]): Promise<{ success?: boolean; error?: string; importCount?: number, updateCount?: number }> {
  const batch = writeBatch(db);
  let importCount = 0;
  let updateCount = 0;

  const inventarioCollection = collection(db, 'inventario');

  for (const item of items) {
    const validation = InventarioEquipoSchema.safeParse(item);
    if (!validation.success) {
      console.error("Validation failed for item:", item, validation.error.issues);
      const errorMessage = validation.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ');
      return { error: `La validación falló para un elemento. Detalles: ${errorMessage}` };
    }
    
    const { id, ...payloadData } = validation.data;
    
    const payload = {
      ...payloadData,
      fechaCompra: payloadData.fechaCompra ? Timestamp.fromDate(new Date(payloadData.fechaCompra)) : null,
      fechaGarantia: payloadData.fechaGarantia ? Timestamp.fromDate(new Date(payloadData.fechaGarantia)) : null,
    };
    
    if (!payload.numeroSerie || payload.numeroSerie.trim() === '') {
        // If there's no serial number, we must create a new entry.
        const newDocRef = doc(inventarioCollection);
        batch.set(newDocRef, { ...payload, createdAt: Timestamp.now() });
        importCount++;
        continue;
    }

    // Check if an item with this serial number already exists.
    const q = query(inventarioCollection, where('numeroSerie', '==', payload.numeroSerie.trim()), limit(1));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        // No existing item found, create a new one
        const newDocRef = doc(inventarioCollection);
        batch.set(newDocRef, { ...payload, createdAt: Timestamp.now() });
        importCount++;
    } else {
        // Existing item found, update it
        const existingDocRef = querySnapshot.docs[0].ref;
        // The payload for update should not include createdAt
        const { createdAt, ...updatePayload } = payload;
        batch.update(existingDocRef, updatePayload);
        updateCount++;
    }
  }

  try {
    await batch.commit();
    revalidatePath('/inventario');
    return { success: true, importCount, updateCount };
  } catch (error: any) {
    console.error("Error importing inventory items in batch: ", error);
    return { error: `Failed to import items. Details: ${error.message}` };
  }
}

export async function unifyScannerNames(): Promise<{success: boolean, updatedCount: number, error?: string}> {
  const oldNames = [
    "CANON DR-C225", 
    "DR-C225 II", 
    "CANON DR-C225 II", 
    "Canon DR-C225II", 
    "ESCANER CANON DR 225"
  ];
  const newName = "ESCANER CANON DR-225II";
  const newModel = "DR-225II";

  const inventarioRef = collection(db, 'inventario');
  const batch = writeBatch(db);
  let updatedCount = 0;

  try {
    // Query for old names in 'nombreEquipo'
    const qNombre = query(inventarioRef, where('nombreEquipo', 'in', oldNames));
    const nombreSnapshot = await getDocs(qNombre);
    nombreSnapshot.forEach(doc => {
      batch.update(doc.ref, { nombreEquipo: newName, modelo: newModel });
      updatedCount++;
    });

    // Query for old names in 'modelo'
    const qModelo = query(inventarioRef, where('modelo', 'in', oldNames));
    const modeloSnapshot = await getDocs(qModelo);
    modeloSnapshot.forEach(doc => {
      // Check if we already updated this doc to avoid duplicate counts
      if (!nombreSnapshot.docs.some(d => d.id === doc.id)) {
        batch.update(doc.ref, { nombreEquipo: newName, modelo: newModel });
        updatedCount++;
      }
    });

    await batch.commit();
    console.log(`Successfully updated ${updatedCount} documents.`);
    revalidatePath('/inventario');
    return { success: true, updatedCount };
  } catch (error: any) {
    console.error("Error unifying scanner names: ", error);
    return { success: false, updatedCount: 0, error: error.message };
  }
}


// User Management Actions
export async function getUsers(): Promise<UserProfileData[]> {
    try {
        const usersCollection = collection(db, 'users');
        const q = query(usersCollection, orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const users = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as UserProfileData;
        });
        return users;
    } catch (error) {
        console.error("Error fetching users: ", error);
        return [];
    }
}

export async function getUserProfile(id: string): Promise<UserProfileData | null> {
    try {
        const docRef = doc(db, 'users', id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as UserProfileData;
        } else {
            return null;
        }
    } catch (error) {
        console.error("Error fetching user profile: ", error);
        return null;
    }
}

export async function ensureUserProfileExists(user: { uid: string; email: string | null; displayName: string | null; photoURL: string | null; }) {
    if (!user.uid) return;
    const userDocRef = doc(db, 'users', user.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (!userDocSnap.exists()) {
        const nameParts = user.displayName?.split(' ') || [];
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ');

        await setDoc(userDocRef, {
            email: user.email,
            displayName: user.displayName || user.email?.split('@')[0] || 'Nuevo Usuario',
            photoURL: user.photoURL || '',
            createdAt: Timestamp.now(),
            cargo: 'AUXILIAR DE SERVICIO TI',
            location: '',
            phoneNumber: '',
            firstName: firstName,
            lastName: lastName,
            documentoIdentidad: '',
            dependencia: '',
            nombreSuperior: '',
        });
    }
}

export async function sendPasswordResetLink(email: string): Promise<{ success: boolean; message: string }> {
  try {
    await sendPasswordResetEmail(auth, email);
    // Always return a success-like message to prevent email enumeration.
    return { success: true, message: 'Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.' };
  } catch (error: any) {
    console.error("Password reset error:", error);
    // To prevent user enumeration, always return a generic success message.
    // You can log the specific error on the server for debugging.
    return { success: true, message: 'Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.' };
  }
}

export async function updateUserProfileByAdmin(userId: string, data: Partial<UserProfileData>): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
    const UpdateSchema = UserProfileSchema.partial().omit({ id: true, email: true, createdAt: true });
    
    const validation = UpdateSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }

    const docRef = doc(db, 'users', userId);

    try {
        const payloadToUpdate: any = { ...validation.data };

        if (payloadToUpdate.firstName !== undefined || payloadToUpdate.lastName !== undefined) {
            const userProfile = await getUserProfile(userId);
            const firstName = payloadToUpdate.firstName ?? userProfile?.firstName ?? '';
            const lastName = payloadToUpdate.lastName ?? userProfile?.lastName ?? '';
            payloadToUpdate.displayName = `${firstName} ${lastName}`.trim();
        }
        
        Object.keys(payloadToUpdate).forEach(key => payloadToUpdate[key] === undefined && delete payloadToUpdate[key]);

        await updateDoc(docRef, payloadToUpdate);

        revalidatePath('/admin/users');
        revalidatePath(`/admin/users/${userId}`);
        revalidatePath(`/admin/users/${userId}/edit`);

        return { success: true };
    } catch (error: any) {
        console.error("Error updating user profile by admin: ", error);
        return { error: `Failed to update user profile. Details: ${error.message}` };
    }
}


// --- Viaticos Actions ---

export async function saveViatico(data: ViaticosData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = ViaticosDataSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'viaticosConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newViaticoId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = `VIA-${String(nextConsecutivoValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const payload = {
        ...validation.data,
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
        fecha: validation.data.fecha ? Timestamp.fromDate(new Date(validation.data.fecha)) : Timestamp.now(),
        items: validation.data.items.map(item => ({
          ...item,
          fechaSalida: item.fechaSalida ? Timestamp.fromDate(new Date(item.fechaSalida)) : null,
          fechaRetorno: item.fechaRetorno ? Timestamp.fromDate(new Date(item.fechaRetorno)) : null,
        })),
        status: 'Pendiente' as const, // Default status
      };
      
      const newViaticoRef = doc(collection(db, 'viaticos'));
      transaction.set(newViaticoRef, payload);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newViaticoRef.id;
    });

    revalidatePath('/financiera/viaticos/historial');
    revalidatePath(`/financiera/viaticos/${newViaticoId}`);
    return { id: newViaticoId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving viatico with transaction: ", error);
    let detailedErrorMessage = 'An unknown error occurred during the transaction.';
    if (error instanceof Error) {
        detailedErrorMessage = error.message;
    }
    return { error: `Failed to save viatico. Details: ${detailedErrorMessage}` };
  }
}

export async function getViaticos(): Promise<(ViaticosData & { id: string })[]> {
  try {
    const viaticosCollection = collection(db, 'viaticos');
    const q = query(viaticosCollection, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        fecha: (data.fecha as Timestamp)?.toDate(),
        items: data.items.map((item: any) => ({
          ...item,
          fechaSalida: (item.fechaSalida as Timestamp)?.toDate(),
          fechaRetorno: (item.fechaRetorno as Timestamp)?.toDate(),
        })),
      } as ViaticosData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching viaticos: ", error);
    return [];
  }
}

export async function getViatico(id: string): Promise<(ViaticosData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'viaticos', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        fecha: (data.fecha as Timestamp)?.toDate(),
         items: data.items.map((item: any) => ({
          ...item,
          fechaSalida: (item.fechaSalida as Timestamp)?.toDate(),
          fechaRetorno: (item.fechaRetorno as Timestamp)?.toDate(),
        })),
      } as ViaticosData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching viatico: ", error);
    return null;
  }
}

export async function updateViaticoStatus(
  id: string, 
  status: ViaticosData['status'], 
  firmaAutorizaNombre: string,
  firmaAutorizaFirma: string,
  rejectionReason?: string
): Promise<{ success?: boolean; error?: string }> {
  const validation = ViaticosDataSchema.shape.status.safeParse(status);
  if (!validation.success) {
    return { error: `Invalid status: ${status}` };
  }

  if (status !== 'Rechazado' && !firmaAutorizaFirma) {
    return { error: 'Se requiere la firma para autorizar.' };
  }
  
  const docRef = doc(db, 'viaticos', id);
  
  try {
    const updatePayload: { 
        status: ViaticosData['status'], 
        firmaAutorizaNombre: string,
        firmaAutorizaFirma: string,
        rejectionReason?: string 
    } = { 
        status, 
        firmaAutorizaNombre,
        firmaAutorizaFirma,
    };

    if (status === 'Rechazado') {
        updatePayload.rejectionReason = rejectionReason || 'No se especificó un motivo.';
    }

    await updateDoc(docRef, updatePayload as any);

    revalidatePath('/financiera/viaticos/historial');
    revalidatePath(`/financiera/viaticos/${id}`);
    
    return { success: true };
  } catch (error: any) {
    console.error("Error updating viatico status: ", error);
    return { error: `Failed to update viatico status. Details: ${error.message}` };
  }
}

// --- Course Progress Actions ---
export async function getUserCourseProgress(userId: string): Promise<string[]> {
  if (!userId) return [];
  try {
    const progressDocRef = doc(db, 'userCourseProgress', userId);
    const docSnap = await getDoc(progressDocRef);
    if (docSnap.exists()) {
      return docSnap.data().completedLessons || [];
    }
    return [];
  } catch (error) {
    console.error("Error fetching user course progress:", error);
    return [];
  }
}

export async function markLessonAsCompleted(userId: string, lessonId: string): Promise<{ success: boolean, error?: string }> {
  if (!userId || !lessonId) {
    return { success: false, error: 'User ID and Lesson ID are required.' };
  }

  try {
    const progressDocRef = doc(db, 'userCourseProgress', userId);
    await setDoc(progressDocRef, {
      completedLessons: arrayUnion(lessonId)
    }, { merge: true });
    
    revalidatePath('/curso-induccion'); // Revalidate the main course page
    revalidatePath(`/curso-induccion/${lessonId}`);

    return { success: true };
  } catch (error) {
    console.error("Error marking lesson as completed:", error);
    return { success: false, error: 'Failed to update progress.' };
  }
}

// --- Telepresencia Actions ---
type ConflictingEventInfo = Omit<TelepresenciaEventData, 'start' | 'end'> & {
  start: string;
  end: string;
  id: string;
}

const roomTranslations: Record<typeof TelepresenciaRoomEnum[number], string> = {
    'SALA_TI': 'Sala TI',
    'SALA_GERENCIA': 'Sala Gerencia',
    'SALA_MAGANGUE': 'Magangué',
    'SALA_EL_CARMEN': 'El Carmen de Bolívar',
    'SALA_RONDA_REAL': 'Ronda Real Piso 2',
    'SALA_CONCEPCION': 'Concepción',
    'SALA_BARRANQUILLA': 'Barranquilla',
    'SALA_SANTA_MARTA': 'Santa Marta',
    'SALA_SINCELEJO': 'Sincelejo',
    'SALA_MONTERIA': 'Montería',
    'OTRA': 'Otra',
    'TODAS': 'TODAS LAS SALAS',
};

export async function saveTelepresenciaEvent(data: TelepresenciaEventData): Promise<{ success: boolean; id?: string; error?: string, conflictError?: boolean, conflictingEvent?: ConflictingEventInfo }> {
    const validation = TelepresenciaEventSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    const validatedData = validation.data;
    const newStart = new Date(validatedData.start);
    const newEnd = new Date(validatedData.end);

    if (isBefore(newStart, new Date())) {
        return { success: false, error: "No se puede agendar una reunión en un horario que ya ha pasado. Por favor, elige una hora futura." };
    }

    try {
        const eventsCollection = collection(db, 'telepresencia');
        
        const dayStart = startOfDay(newStart);
        const dayEnd = endOfDay(newStart);

        const q = query(eventsCollection,
            where('end', '>', Timestamp.fromDate(dayStart)),
            where('start', '<', Timestamp.fromDate(dayEnd))
        );
        
        const dayEventsSnap = await getDocs(q);
        const dayEvents = dayEventsSnap.docs.map(doc => ({
            id: doc.id,
            ...(doc.data() as Omit<TelepresenciaEventData, 'start'|'end'>), 
            start: (doc.data().start as Timestamp).toDate(),
            end: (doc.data().end as Timestamp).toDate()
        }));

        const conflictingEvents = dayEvents.filter(event => {
            const hasRoomConflict = event.rooms.some(room => validatedData.rooms.includes(room));
            const hasTimeOverlap = isBefore(event.start, newEnd) && isAfter(event.end, newStart);
            return hasRoomConflict && hasTimeOverlap;
        });

        if (conflictingEvents.length > 0) {
            const conflictDetails = conflictingEvents.map(conflict => {
                const conflictingRoom = validatedData.rooms.find(room => conflict.rooms.includes(room));
                return `La sala "${roomTranslations[conflictingRoom!] || conflictingRoom}" ya está ocupada de ${format(conflict.start, 'p', {locale: es})} a ${format(conflict.end, 'p', {locale: es})}.`;
            });
            
            const errorMessage = `Conflicto de horario: ${conflictDetails.join(' ')}`;
            
            const firstConflict = conflictingEvents[0];
            const serializableConflictingEvent = {
                ...firstConflict,
                start: firstConflict.start.toISOString(),
                end: firstConflict.end.toISOString(),
            };

            return { 
                success: false,
                error: errorMessage,
                conflictError: true,
                conflictingEvent: serializableConflictingEvent
            };
        }

        const newEventRef = doc(collection(db, 'telepresencia'));
        const payload = {
            ...validatedData,
            start: Timestamp.fromDate(newStart),
            end: Timestamp.fromDate(newEnd),
        };
        await setDoc(newEventRef, payload);
        
        revalidatePath('/utilidades/telepresencia');
        return { success: true, id: newEventRef.id };

    } catch (error: any) {
        console.error("Error saving telepresencia event: ", error);
        if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string' && error.message.includes('requires an index')) {
          return { success: false, error: 'La base de datos requiere una configuración de índice para esta consulta. Por favor, contacta al administrador.' };
        }
        return { success: false, error: `Failed to save event. Details: ${error.message}` };
    }
}

export async function updateTelepresenciaEvent(id: string, data: TelepresenciaEventData): Promise<{ success: boolean; error?: string, conflictError?: boolean }> {
    const validation = TelepresenciaEventSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    const validatedData = validation.data;
    const docRef = doc(db, 'telepresencia', id);
    
    const newStart = new Date(validatedData.start);
    const newEnd = new Date(validatedData.end);

    try {
        const payload = {
            ...validatedData,
            start: Timestamp.fromDate(newStart),
            end: Timestamp.fromDate(newEnd),
        };
        await updateDoc(docRef, payload as any);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating telepresencia event: ", error);
        return { success: false, error: `Failed to update event. Details: ${error.message}` };
    }
}


export async function getTelepresenciaEvents(): Promise<(TelepresenciaEventData & { id: string })[]> {
  try {
    const eventsCollection = collection(db, 'telepresencia');
    const q = query(eventsCollection, orderBy('start', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        start: (data.start as Timestamp).toDate(),
        end: (data.end as Timestamp).toDate(),
      } as TelepresenciaEventData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching telepresencia events: ", error);
    return [];
  }
}

export async function deleteTelepresenciaEvent(id: string): Promise<{ success?: boolean; error?: string; }> {
  if (!id) {
    return { error: "Event ID is required." };
  }
  try {
    await deleteDoc(doc(db, 'telepresencia', id));
    revalidatePath('/utilidades/telepresencia');
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting telepresencia event: ", error);
    return { error: `Failed to delete event. Details: ${error.message}` };
  }
}

export async function generateIcsFile(event: TelepresenciaEventData): Promise<{ value?: string, error?: string }> {
  const { start, end, title, observation, rooms } = event;
  
  if (!start || !end || !title) {
    return { error: 'Datos del evento incompletos.' };
  }

  const icsEvent = {
    start: [start.getUTCFullYear(), start.getUTCMonth() + 1, start.getUTCDate(), start.getUTCHours(), start.getUTCMinutes()] as ics.DateArray,
    end: [end.getUTCFullYear(), end.getUTCMonth() + 1, end.getUTCDate(), end.getUTCHours(), end.getUTCMinutes()] as ics.DateArray,
    title,
    description: observation,
    location: rooms.join(', '),
  };

  const { error, value } = ics.createEvent(icsEvent);

  if (error) {
    console.error('Error creating ICS file:', error);
    return { error: 'No se pudo generar el archivo .ics' };
  }
  
  return { value };
}

// --- Mantenimiento Programado Actions ---

export async function getMantenimiento(id: string): Promise<(MantenimientoProgramadoData & { id: string }) | null> {
    try {
        const docRef = doc(db, 'mantenimientosProgramados', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                date: (data.date as Timestamp).toDate(),
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as MantenimientoProgramadoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching mantenimiento: ", error);
        return null;
    }
}

export async function saveMantenimientoProgramado(data: MantenimientoProgramadoData): Promise<{ success: boolean; id?: string; error?: string }> {
    const validation = MantenimientoProgramadoSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    try {
        const payload = {
            ...validation.data,
            date: Timestamp.fromDate(new Date(validation.data.date)),
            createdAt: Timestamp.now(),
        };
        const docRef = await addDoc(collection(db, 'mantenimientosProgramados'), payload);
        revalidatePath('/mantenimiento/cronograma');
        return { success: true, id: docRef.id };
    } catch (error: any) {
        console.error("Error saving mantenimiento programado: ", error);
        return { success: false, error: `Failed to save event. Details: ${error.message}` };
    }
}

export async function saveMantenimientosBatch(tasks: Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>[]): Promise<{ success: boolean; count?: number; error?: string }> {
    const batch = writeBatch(db);
    
    for (const task of tasks) {
        const validation = MantenimientoProgramadoSchema.omit({id: true, createdAt: true}).safeParse(task);
        if (!validation.success) {
            return { success: false, error: `Validation failed for task: ${task.title}` };
        }

        const newDocRef = doc(collection(db, 'mantenimientosProgramados'));
        const payload = {
            ...validation.data,
            date: Timestamp.fromDate(new Date(validation.data.date)),
            createdAt: Timestamp.now(),
        };
        batch.set(newDocRef, payload);
    }
    
    try {
        await batch.commit();
        revalidatePath('/mantenimiento/cronograma');
        revalidatePath('/mantenimiento/listado');
        return { success: true, count: tasks.length };
    } catch (error: any) {
        console.error("Error saving batch maintenance: ", error);
        return { success: false, error: `Failed to save batch. Details: ${error.message}` };
    }
}


export async function getMantenimientosProgramados(): Promise<(MantenimientoProgramadoData & { id: string })[]> {
  try {
    const eventsCollection = collection(db, 'mantenimientosProgramados');
    const q = query(eventsCollection, orderBy('date', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        date: (data.date as Timestamp).toDate(),
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as MantenimientoProgramadoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching mantenimientos programados: ", error);
    return [];
  }
}

export async function updateMantenimientoProgramado(id: string, data: Partial<MantenimientoProgramadoData>): Promise<{ success: boolean; error?: string, issues?: ZodIssue[] }> {
    const validation = MantenimientoProgramadoSchema.partial().safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed", issues: validation.error.issues };
    }

    const docRef = doc(db, 'mantenimientosProgramados', id);
    try {
        const payload = { ...validation.data };
        if (payload.date) {
            payload.date = Timestamp.fromDate(new Date(payload.date)) as any;
        }

        await updateDoc(docRef, payload);
        revalidatePath('/mantenimiento/cronograma');
        return { success: true };
    } catch (error: any) {
        console.error('Error updating maintenance task:', error);
        return { success: false, error: error.message };
    }
}

export async function updateMantenimientoStatus(
  taskId: string,
  status: MantenimientoProgramadoData['status']
): Promise<{ success: boolean; error?: string }> {
  const docRef = doc(db, 'mantenimientosProgramados', taskId);
  try {
    await updateDoc(docRef, { status: status });
    revalidatePath('/mantenimiento/cronograma');
    return { success: true };
  } catch (error: any) {
    console.error('Error updating maintenance status:', error);
    return { success: false, error: error.message };
  }
}

export async function updateMantenimientoObservaciones(
  taskId: string,
  observaciones: string
): Promise<{ success: boolean; error?: string }> {
  const docRef = doc(db, 'mantenimientosProgramados', taskId);
  try {
    await updateDoc(docRef, { observaciones });
    revalidatePath('/mantenimiento/cronograma');
    return { success: true };
  } catch (error: any) {
    console.error('Error updating maintenance observations:', error);
    return { success: false, error: error.message };
  }
}


// --- Informe Tecnico Actions ---
export async function saveInformeTecnico(data: InformeTecnicoData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = InformeTecnicoDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for InformeTecnico:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'informesTecnicosConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newInformeId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = `IT-${String(nextConsecutivoValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const payload = {
        ...validation.data,
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
        fechaInforme: validation.data.fechaInforme ? Timestamp.fromDate(new Date(validation.data.fechaInforme)) : Timestamp.now(),
        fechaEntregaEquipo: validation.data.fechaEntregaEquipo ? Timestamp.fromDate(new Date(validation.data.fechaEntregaEquipo)) : null,
        fechaHoraEvento: validation.data.fechaHoraEvento ? Timestamp.fromDate(new Date(validation.data.fechaHoraEvento)) : null,
      };

      const newInformeRef = doc(collection(db, 'informesTecnicos'));
      transaction.set(newInformeRef, payload);

      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextConsecutivoValue });
      } else {
        transaction.set(counterRef, { currentValue: nextConsecutivoValue });
      }

      return newInformeRef.id;
    });

    revalidatePath('/gestion-actas/informe-tecnico/historial');
    revalidatePath(`/gestion-actas/informe-tecnico/${newInformeId}`);
    return { id: newInformeId, consecutivoPlaceholder: consecutivoFormattedForToast };

  } catch (error: any) {
    console.error("Error saving informe técnico with transaction: ", error);
    let detailedErrorMessage = 'An unknown error occurred during the transaction.';
    if (error instanceof Error) {
        detailedErrorMessage = error.message;
    }
    return { error: `Failed to save informe. Details: ${detailedErrorMessage}` };
  }
}

export async function getInformesTecnicos(): Promise<(InformeTecnicoData & { id: string })[]> {
  try {
    const informesCollection = collection(db, 'informesTecnicos');
    const q = query(informesCollection, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        fechaInforme: (data.fechaInforme as Timestamp)?.toDate(),
        fechaEntregaEquipo: (data.fechaEntregaEquipo as Timestamp)?.toDate(),
        fechaHoraEvento: (data.fechaHoraEvento as Timestamp)?.toDate(),
      } as InformeTecnicoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching informes técnicos: ", error);
    return [];
  }
}

export async function getInformeTecnico(id: string): Promise<(InformeTecnicoData & { id: string }) | null> {
  try {
    const docRef = doc(db, 'informesTecnicos', id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        fechaInforme: (data.fechaInforme as Timestamp)?.toDate(),
        fechaEntregaEquipo: (data.fechaEntregaEquipo as Timestamp)?.toDate(),
        fechaHoraEvento: (data.fechaHoraEvento as Timestamp)?.toDate(),
      } as InformeTecnicoData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching informe técnico: ", error);
    return null;
  }
}



'use server';

import { db, auth } from '@/lib/firebase';
import { ActaDataSchema, type ActaData, EntregaRetiroActaDataSchema, type EntregaRetiroActaData, RemisionDataSchema, type RemisionData, ProductSchema, type ProductData, OrderSchema, type OrderData, UserProfileSchema, type UserProfileData, SatisfaccionMantenimientoSchema, type SatisfaccionMantenimientoData, MantenimientoProgramadoSchema, type MantenimientoProgramadoData, InformeTecnicoDataSchema, type InformeTecnicoData, ViaticosDataSchema, type ViaticosData, UserCourseProgressSchema, type UserCourseProgressData, TelepresenciaEventSchema, type TelepresenciaEventData, PrestamoEquipoDataSchema, type PrestamoEquipoData, InventarioEquipoSchema, type InventarioEquipoData, InventarioProductoSchema, type InventarioProductoData, EncuestaPreguntaSchema, type EncuestaPreguntaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, setDoc, updateDoc, where, limit, deleteDoc, writeBatch, arrayUnion, WriteBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { z, type ZodIssue } from 'zod';
import { storage } from '@/lib/firebase';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { addMonths, isPast, differenceInDays } from 'date-fns';
import { sendPasswordResetEmail, deleteUser } from 'firebase/auth';
import { createEvents } from 'ics';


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

  const counterRef = doc(db, 'counters', 'actasConsecutivo');
  let consecutivoFormattedForToast = 'N/A';

  try {
    const newActaId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextConsecutivoValue = 1;
      if (counterSnap.exists()) {
        nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
      }

      const consecutivoFormatted = `ACTA-${String(nextConsecutivoValue).padStart(5, '0')}`;
      consecutivoFormattedForToast = consecutivoFormatted;

      const actaPayload = {
        ...validation.data,
        serials: (validation.data.equipos
          ?.map(eq => eq.serial?.trim())
          .filter((s): s is string => !!s && s.length > 0) || [])
          .map(s => s.toLowerCase()),
        consecutivo: consecutivoFormatted,
        fechaCreacion: Timestamp.now(),
        // Ensure fechaMantenimiento is a Timestamp if it's a date object or string
        fechaMantenimiento: validation.data.fechaMantenimiento ? Timestamp.fromDate(new Date(validation.data.fechaMantenimiento)) : null,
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
        fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate() : new Date(),
        fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento) : null,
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
        fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate() : null,
        fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento) : null,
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
    const q = query(
      actasCollection,
      where('serials', 'array-contains', serial.trim().toLowerCase())
    );
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return null;
    }

    const actas = querySnapshot.docs
      .map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate() : null,
          fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento) : null,
        } as ActaData & { id: string };
      })
      .sort((a, b) => (b.fechaCreacion?.getTime() ?? 0) - (a.fechaCreacion?.getTime() ?? 0));
    
    return actas[0];

  } catch (error) {
    console.error("Error fetching acta by serial: ", error);
    return null;
  }
}

export async function findActas(searchTerm: string): Promise<(ActaData & { id: string })[]> {
    if (!searchTerm || searchTerm.trim() === '') {
        return [];
    }
    
    const trimmedSearchTerm = searchTerm.trim();
    const lowercasedSearchTerm = trimmedSearchTerm.toLowerCase();

    try {
        const actasCollection = collection(db, 'actas');

        const consecutivoQuery = query(actasCollection, where('consecutivo', '==', trimmedSearchTerm.toUpperCase()));
        const cedulaQuery = query(actasCollection, where('cedula', '==', trimmedSearchTerm));
        const serialQuery = query(actasCollection, where('serials', 'array-contains', lowercasedSearchTerm));

        const [consecutivoSnapshot, cedulaSnapshot, serialSnapshot] = await Promise.all([
            getDocs(consecutivoQuery),
            getDocs(cedulaQuery),
            getDocs(serialQuery),
        ]);

        const resultsMap = new Map<string, ActaData & { id: string }>();

        const processSnapshot = (snapshot: any) => {
            snapshot.docs.forEach((doc: any) => {
                if (!resultsMap.has(doc.id)) {
                    const data = doc.data();
                    resultsMap.set(doc.id, {
                        id: doc.id,
                        ...data,
                        fechaCreacion: data.fechaCreacion ? (data.fechaCreacion as Timestamp).toDate() : null,
                        fechaMantenimiento: data.fechaMantenimiento ? new Date(data.fechaMantenimiento instanceof Timestamp ? data.fechaMantenimiento.toDate() : data.fechaMantenimiento) : null,
                    } as ActaData & { id: string });
                }
            });
        };

        processSnapshot(consecutivoSnapshot);
        processSnapshot(cedulaSnapshot);
        processSnapshot(serialSnapshot);

        const allActas = Array.from(resultsMap.values());
        
        allActas.sort((a, b) => (b.fechaCreacion?.getTime() ?? 0) - (a.fechaCreacion?.getTime() ?? 0));
        
        return allActas;

    } catch (error) {
        console.error("Error finding actas:", error);
        return [];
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
        fechaSolicitud: validation.data.fechaSolicitud ? Timestamp.fromDate(new Date(validation.data.fechaSolicitud)) : Timestamp.now(),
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

export async function updateRemision(id: string, data: Partial<RemisionData>): Promise<{ success: boolean; error?: string }> {
  const docRef = doc(db, 'remisiones', id);
  try {
      await updateDoc(docRef, data);
      revalidatePath(`/remisiones/historial`);
      revalidatePath(`/remisiones/${id}`);
      return { success: true };
  } catch (error: any) {
      console.error("Error updating remision:", error);
      return { success: false, error: error.message };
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

// e-lab Order Actions
export async function saveOrder(data: OrderData): Promise<{ id?: string; orderNumber?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = OrderSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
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

export async function getOrders(userId?: string): Promise<(OrderData & { id: string })[]> {
  try {
    const ordersCollection = collection(db, 'orders');
    
    let q;
    if (userId) {
      q = query(ordersCollection, where('userId', '==', userId), orderBy('createdAt', 'desc'));
    } else {
      q = query(ordersCollection, orderBy('createdAt', 'desc'));
    }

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
  dispatcher: { name: string; cedula: string },
  reason?: string
): Promise<{ success?: boolean; error?: string, remisionId?: string }> {
  const validation = OrderSchema.shape.status.safeParse(status);
  if (!validation.success) {
    return { error: `Invalid status: ${status}` };
  }

  const docRef = doc(db, 'orders', id);
  try {
      const orderSnap = await getDoc(docRef);
      if (!orderSnap.exists()) {
          return { error: "Pedido no encontrado." };
      }
      const orderData = orderSnap.data() as OrderData;

      const updatePayload: { status: OrderData['status'], cancellationReason?: string } = { status };
      let newRemisionId: string | undefined = undefined;

      if (status === 'cancelled') {
          updatePayload.cancellationReason = reason || 'No se especificó un motivo.';
      }

      await updateDoc(docRef, updatePayload as any);

      if (status === 'shipped') {
          // Create a Remision when order is shipped
          const remisionData: RemisionData = {
              origen: 'Bodega Principal',
              destino: `${orderData.shippingAddress.address}, ${orderData.shippingAddress.city}`,
              fechaSolicitud: new Date(),
              tiposItems: { equipos: true, facturas: false, otros: false },
              elementos: orderData.items.map(item => ({
                  serial: item.id, // Or a more specific serial if available
                  cantidad: item.quantity,
                  descripcion: item.name
              })),
              observaciones: `Remisión para pedido #${orderData.orderNumber}. Despachado por: ${dispatcher.name} (C.C: ${dispatcher.cedula}).`,
              entregaNombre: dispatcher.name,
              entregaCC: dispatcher.cedula,
              estado: 'Pendiente',
          };
          const remisionResult = await saveRemision(remisionData);
          if (remisionResult.id) {
            newRemisionId = remisionResult.id;
          } else {
            console.error("Failed to create remision for shipped order:", remisionResult.error);
          }
      }

      revalidatePath('/admin/elab/orders');
      revalidatePath(`/admin/elab/orders/${id}`);
      
      return { success: true, remisionId: newRemisionId };
  } catch (error: any) {
      console.error("Error updating order status: ", error);
      return { error: `Failed to update order status. Details: ${error.message}` };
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

export async function getPendingRemisionesCount(): Promise<number> {
  try {
    const remisionesCollection = collection(db, 'remisiones');
    const q = query(remisionesCollection, where('estado', '==', 'Pendiente'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching remisiones count: ", error);
    return 0;
  }
}

export async function getPendingPrestamosCount(): Promise<number> {
  try {
    const prestamosCollection = collection(db, 'prestamosEquipos');
    const q = query(prestamosCollection, where('status', '==', 'Pendiente'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching pending prestamos count: ", error);
    return 0;
  }
}

export async function getPendingViaticosCount(): Promise<number> {
  try {
    const viaticosCollection = collection(db, 'viaticos');
    const q = query(viaticosCollection, where('status', '==', 'Pendiente'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error("Error fetching pending viaticos count: ", error);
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

export async function saveInventarioEquipo(data: InventarioEquipoData): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = InventarioEquipoSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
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
    return { success: true, id: docRef.id };
  } catch (error: any) {
    console.error("Error saving inventory item: ", error);
    return { success: false, error: `Failed to save item. Details: ${error.message}` };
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

export async function updateInventarioEquipo(id: string, data: InventarioEquipoData): Promise<{ success: boolean; error?: string }> {
    const validation = InventarioEquipoSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    const docRef = doc(db, 'inventario', id);
    try {
        await updateDoc(docRef, {
            ...validation.data,
            fechaCompra: validation.data.fechaCompra ? Timestamp.fromDate(new Date(validation.data.fechaCompra)) : null,
            fechaGarantia: validation.data.fechaGarantia ? Timestamp.fromDate(new Date(validation.data.fechaGarantia)) : null,
        } as any);
        revalidatePath('/inventario');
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
        revalidatePath('/inventario');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting inventory item:", error);
        return { success: false, error: error.message };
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

export async function getUserProfile(uid: string): Promise<UserProfileData | null> {
    if (!uid) return null;
    try {
        const userDocRef = doc(db, 'users', uid);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
            const data = userDocSnap.data();
            return {
                id: userDocSnap.id,
                ...data,
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as UserProfileData;
        }
        return null;
    } catch (error) {
        console.error("Error fetching user profile:", error);
        return null;
    }
}

export async function updateUserProfileByAdmin(uid: string, data: Partial<UserProfileData>): Promise<{ success: boolean; error?: string }> {
    if (!uid) return { success: false, error: 'User ID is required.' };
    const userDocRef = doc(db, 'users', uid);
    try {
        await updateDoc(userDocRef, data);
        revalidatePath(`/admin/users/${uid}`);
        revalidatePath(`/admin/users/${uid}/edit`);
        revalidatePath('/admin/users');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating user profile by admin:", error);
        return { success: false, error: error.message };
    }
}

export async function findUserByCedula(cedula: string): Promise<(UserProfileData & { id: string }) | null> {
    if (!cedula || cedula.trim() === '') {
        return null;
    }
    try {
        const usersCollection = collection(db, 'users');
        const q = query(
            usersCollection,
            where('documentoIdentidad', '==', cedula.trim()),
            limit(1)
        );
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return null;
        }

        const userDoc = querySnapshot.docs[0];
        const data = userDoc.data();
        
        return {
            id: userDoc.id,
            ...data,
            createdAt: (data.createdAt as Timestamp)?.toDate(),
        } as UserProfileData & { id: string };

    } catch (error) {
        console.error("Error fetching user by cedula: ", error);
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
            cargo: '',
            location: '',
            phoneNumber: '',
            firstName: firstName,
            lastName: lastName,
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
    return { success: true, message: 'Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.' };
  }
}

// Course Progress Actions
export async function markLessonAsCompleted(userId: string, lessonId: string): Promise<{ success: boolean; error?: string }> {
    if (!userId || !lessonId) {
        return { success: false, error: "User ID and Lesson ID are required." };
    }
    const userProgressRef = doc(db, 'courseProgress', userId);
    try {
        await setDoc(userProgressRef, {
            completedLessons: arrayUnion(lessonId)
        }, { merge: true });
        revalidatePath('/curso-induccion');
        revalidatePath(`/curso-induccion/${lessonId}`);
        return { success: true };
    } catch (error: any) {
        console.error("Error marking lesson as completed:", error);
        return { success: false, error: error.message };
    }
}

export async function getUserCourseProgress(userId: string): Promise<string[]> {
    if (!userId) return [];
    try {
        const userProgressRef = doc(db, 'courseProgress', userId);
        const docSnap = await getDoc(userProgressRef);
        if (docSnap.exists()) {
            const data = docSnap.data() as UserCourseProgressData;
            return data.completedLessons || [];
        }
        return [];
    } catch (error) {
        console.error("Error fetching user course progress:", error);
        return [];
    }
}


// Prestamo de Equipos Actions

export async function savePrestamoEquipo(data: PrestamoEquipoData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = PrestamoEquipoDataSchema.safeParse(data);
    if (!validation.success) {
      return { error: "Validation failed", issues: validation.error.issues };
    }
  
    const counterRef = doc(db, 'counters', 'prestamosConsecutivo');
    let consecutivoFormattedForToast = 'N/A';
  
    try {
      const newPrestamoId = await runTransaction(db, async (transaction) => {
        const counterSnap = await transaction.get(counterRef);
        let nextValue = 1;
        if (counterSnap.exists()) {
          nextValue = (counterSnap.data().currentValue || 0) + 1;
        }
  
        const consecutivo = `PREST-${String(nextValue).padStart(5, '0')}`;
        consecutivoFormattedForToast = consecutivo;
        
        const payload = {
          ...validation.data,
          consecutivo: consecutivo,
          fechaSolicitud: Timestamp.now(),
          fechaPrestamo: validation.data.fechaPrestamo ? Timestamp.fromDate(new Date(validation.data.fechaPrestamo)) : null,
          fechaDevolucion: validation.data.fechaDevolucion ? Timestamp.fromDate(new Date(validation.data.fechaDevolucion)) : null,
          fechaInicio: validation.data.fechaInicio ? Timestamp.fromDate(new Date(validation.data.fechaInicio)) : null,
          fechaFin: validation.data.fechaFin ? Timestamp.fromDate(new Date(validation.data.fechaFin)) : null,
        };
  
        const newPrestamoRef = doc(collection(db, 'prestamosEquipos'));
        transaction.set(newPrestamoRef, payload);
  
        if (counterSnap.exists()) {
          transaction.update(counterRef, { currentValue: nextValue });
        } else {
          transaction.set(counterRef, { currentValue: nextValue });
        }
  
        return newPrestamoRef.id;
      });
  
      revalidatePath('/prestamos/historial');
      revalidatePath(`/prestamos/${newPrestamoId}`);
      revalidatePath('/prestamos/entregas');
      return { id: newPrestamoId, consecutivoPlaceholder: consecutivoFormattedForToast };
  
    } catch (error: any) {
      console.error("Error saving prestamo:", error);
      return { error: `Failed to save prestamo. Details: ${error.message}` };
    }
}

const toISOorNull = (date: any): string | null => {
    if (date instanceof Timestamp) {
        return date.toDate().toISOString();
    }
    if (date instanceof Date) {
        return date.toISOString();
    }
    return null;
};


export async function getPrestamosEquipos(): Promise<(PrestamoEquipoData & { id: string })[]> {
    try {
        const prestamosCollection = collection(db, 'prestamosEquipos');
        const q = query(prestamosCollection, orderBy('fechaSolicitud', 'desc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fechaSolicitud: toISOorNull(data.fechaSolicitud),
                fechaPrestamo: toISOorNull(data.fechaPrestamo),
                fechaInicio: toISOorNull(data.fechaInicio),
                fechaFin: toISOorNull(data.fechaFin),
                fechaAprobacion: toISOorNull(data.fechaAprobacion),
                fechaDevolucion: toISOorNull(data.fechaDevolucion),
            } as unknown as PrestamoEquipoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching prestamos: ", error);
        return [];
    }
}

export async function getPrestamosEntregados(): Promise<(PrestamoEquipoData & { id: string })[]> {
  try {
      const prestamosCollection = collection(db, 'prestamosEquipos');
      const q = query(prestamosCollection, where('status', 'in', ['Pendiente', 'Aprobado', 'Entregado']));
      const querySnapshot = await getDocs(q);
      
      const prestamos = querySnapshot.docs.map(doc => {
          const data = doc.data();
          return {
              id: doc.id,
              ...data,
              fechaSolicitud: toISOorNull(data.fechaSolicitud),
              fechaPrestamo: toISOorNull(data.fechaPrestamo),
              fechaInicio: toISOorNull(data.fechaInicio),
              fechaFin: toISOorNull(data.fechaFin),
              fechaAprobacion: toISOorNull(data.fechaAprobacion),
              fechaDevolucion: toISOorNull(data.fechaDevolucion),
          } as unknown as PrestamoEquipoData & { id: string };
      });
      
      // Sort in-memory because Firestore doesn't allow inequality filter with orderBy on a different field
      return prestamos.sort((a, b) => new Date(b.fechaSolicitud!).getTime() - new Date(a.fechaSolicitud!).getTime());

  } catch (error) {
    console.error("Error fetching active loans: ", error);
    return [];
  }
}

export async function getPrestamoEquipo(id: string): Promise<(PrestamoEquipoData & { id: string }) | null> {
    try {
        const docRef = doc(db, 'prestamosEquipos', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                fechaSolicitud: toISOorNull(data.fechaSolicitud),
                fechaPrestamo: toISOorNull(data.fechaPrestamo),
                fechaInicio: toISOorNull(data.fechaInicio),
                fechaFin: toISOorNull(data.fechaFin),
                fechaAprobacion: toISOorNull(data.fechaAprobacion),
                fechaDevolucion: toISOorNull(data.fechaDevolucion),
                fechaCreacion: toISOorNull(data.fechaCreacion),
            } as unknown as PrestamoEquipoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching prestamo:", error);
        return null;
    }
}

export async function updatePrestamoStatus(
  id: string,
  status: NonNullable<PrestamoEquipoData['status']>,
  details?: Partial<PrestamoEquipoData>
): Promise<{ success: boolean; error?: string }> {
  const docRef = doc(db, 'prestamosEquipos', id);
  try {
    const updatePayload: any = { status };

    if (details) {
      for (const [key, value] of Object.entries(details)) {
        if (value !== undefined) {
          if (['fechaAprobacion', 'fechaDevolucion'].includes(key) && value instanceof Date) {
            updatePayload[key] = Timestamp.fromDate(value);
          } else {
            updatePayload[key] = value;
          }
        }
      }
    }
    
    await updateDoc(docRef, updatePayload);

    revalidatePath('/prestamos/historial');
    revalidatePath(`/prestamos/${id}`);
    revalidatePath('/prestamos/entregas');
    
    return { success: true };
  } catch (error: any) {
    console.error("Error updating prestamo status:", error);
    return { error: `Failed to update status. Details: ${error.message}` };
  }
}

// Telepresencia Actions

type Evento = TelepresenciaEventData & { id: string };
export async function saveTelepresenciaEvent(data: TelepresenciaEventData): Promise<{ success: boolean; error?: string, conflictError?: boolean, conflictingEvent?: Evento }> {
    const validation = TelepresenciaEventSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: validation.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ') };
    }
    const { start, end, rooms } = validation.data;

    // Simplified query to get all potentially conflicting events
    const eventsCollection = collection(db, 'telepresencia');
    const q = query(
        eventsCollection,
        where('end', '>', Timestamp.fromDate(start))
    );

    try {
        const querySnapshot = await getDocs(q);
        const conflictingEventDoc = querySnapshot.docs.find(doc => {
            const event = doc.data() as TelepresenciaEventData;
            const eventStart = (event.start as any).toDate(); // Convert Timestamp to Date
            const eventEnd = (event.end as any).toDate(); // Convert Timestamp to Date
            
            const hasRoomConflict = event.rooms.some(room => rooms.includes(room));
            if (!hasRoomConflict) {
                return false;
            }

            // Check for overlap: (StartA < EndB) and (EndA > StartB)
            return start < eventEnd && end > eventStart;
        });

        if (conflictingEventDoc) {
            const conflictData = conflictingEventDoc.data() as TelepresenciaEventData;
            return {
                success: false,
                error: `Conflicto de horario. La sala ya está reservada para "${conflictData.title}" en ese horario.`,
                conflictError: true,
                conflictingEvent: {
                    ...conflictData,
                    id: conflictingEventDoc.id,
                    start: (conflictData.start as any).toDate().toISOString(),
                    end: (conflictData.end as any).toDate().toISOString(),
                } as unknown as Evento
            };
        }

        // If no conflict, proceed to save
        const payload = { ...validation.data, createdAt: Timestamp.now() };
        await addDoc(eventsCollection, payload);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };

    } catch (error: any) {
        console.error("Error checking for conflicts or saving event:", error);
        return { success: false, error: `Error en la base de datos: ${error.message}` };
    }
}


export async function getTelepresenciaEvents(): Promise<(TelepresenciaEventData & { id: string })[]> {
  try {
    const q = query(collection(db, 'telepresencia'), orderBy('start', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
        const data = doc.data();
        return { 
            id: doc.id,
            ...data,
            start: toISOorNull(data.start),
            end: toISOorNull(data.end),
            createdAt: toISOorNull(data.createdAt),
        } as unknown as TelepresenciaEventData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching telepresencia events:", error);
    return [];
  }
}

export async function updateTelepresenciaEvent(id: string, data: Partial<TelepresenciaEventData>): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'telepresencia', id);
        await updateDoc(docRef, data);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteTelepresenciaEvent(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'telepresencia', id);
        await deleteDoc(docRef);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function generateIcsFile(event: TelepresenciaEventData): Promise<{ value: string | null; error: string | null }> {
  const start = new Date(event.start);
  const end = new Date(event.end);
  const startArray: [number, number, number, number, number] = [start.getFullYear(), start.getMonth() + 1, start.getDate(), start.getHours(), start.getMinutes()];
  const endArray: [number, number, number, number, number] = [end.getFullYear(), end.getMonth() + 1, end.getDate(), end.getHours(), end.getMinutes()];

  const eventDetails = {
    title: event.title,
    description: event.observation || '',
    start: startArray,
    end: endArray,
    location: event.rooms.join(', '),
    organizer: { name: 'Mutual Ser', email: event.user },
  };

  return new Promise((resolve) => {
    createEvents([eventDetails], (error, value) => {
      if (error) {
        console.error(error);
        resolve({ error: "No se pudo generar el archivo .ics", value: null });
        return;
      }
      resolve({ value, error: null });
    });
  });
}


// SATISFACCION ENCUESTA
export async function saveSatisfaccionMantenimiento(data: SatisfaccionMantenimientoData): Promise<{ success: boolean, id?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = SatisfaccionMantenimientoSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }

  const actaRef = doc(db, 'actas', data.actaId);
  const surveyRef = doc(collection(db, 'encuestasSatisfaccion'));

  try {
    await runTransaction(db, async (transaction) => {
      const actaDoc = await transaction.get(actaRef);
      if (!actaDoc.exists() || actaDoc.data().encuestaCompletada) {
        throw new Error("Acta no encontrada o la encuesta ya ha sido completada.");
      }

      transaction.set(surveyRef, { ...validation.data, fechaCreacion: Timestamp.now() });
      transaction.update(actaRef, { encuestaCompletada: true });
    });
    
    revalidatePath(`/encuesta/mantenimiento/${data.actaId}`);
    revalidatePath('/admin/reportes/encuestas-satisfaccion');
    return { success: true, id: surveyRef.id };
  } catch (error: any) {
    console.error("Error saving satisfaction survey:", error);
    return { success: false, error: error.message };
  }
}

export async function getSatisfaccionSurveys(): Promise<(SatisfaccionMantenimientoData & { id: string })[]> {
  try {
    const surveysCollection = collection(db, 'encuestasSatisfaccion');
    const q = query(surveysCollection, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
      } as SatisfaccionMantenimientoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching satisfaction surveys: ", error);
    return [];
  }
}

export async function getSatisfaccionMantenimiento(actaId: string): Promise<SatisfaccionMantenimientoData | null> {
    const q = query(collection(db, 'encuestasSatisfaccion'), where('actaId', '==', actaId), limit(1));
    try {
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            return null;
        }
        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            ...data,
            fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        } as SatisfaccionMantenimientoData;
    } catch (error) {
        console.error("Error fetching satisfaction survey by actaId: ", error);
        return null;
    }
}

// CRONOGRAMA DE MANTENIMIENTO
export async function saveMantenimientosBatch(tasks: Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>[]): Promise<{ success: boolean; error?: string; count?: number }> {
    const batch = writeBatch(db);
    let count = 0;

    tasks.forEach(task => {
        const validation = MantenimientoProgramadoSchema.omit({ id: true, createdAt: true }).safeParse(task);
        if (validation.success) {
            const docRef = doc(collection(db, 'mantenimientosProgramados'));
            batch.set(docRef, { ...validation.data, createdAt: Timestamp.now() });
            count++;
        } else {
            console.warn("Skipping invalid task data:", validation.error);
        }
    });

    try {
        await batch.commit();
        revalidatePath('/mantenimiento/cronograma');
        return { success: true, count };
    } catch (error: any) {
        console.error("Error saving maintenance batch:", error);
        return { success: false, error: error.message };
    }
}

export async function getMantenimientosProgramados(): Promise<(MantenimientoProgramadoData & { id: string })[]> {
    try {
        const q = query(collection(db, 'mantenimientosProgramados'), orderBy('date', 'asc'));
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
        console.error("Error fetching scheduled maintenances:", error);
        return [];
    }
}

export async function updateMantenimientoProgramado(id: string, data: Partial<MantenimientoProgramadoData>): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'mantenimientosProgramados', id);
        await updateDoc(docRef, data);
        revalidatePath('/mantenimiento/cronograma');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating scheduled maintenance:", error);
        return { success: false, error: error.message };
    }
}

export async function deleteMantenimientoProgramado(id: string): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'mantenimientosProgramados', id);
        await deleteDoc(docRef);
        revalidatePath('/mantenimiento/cronograma');
        return { success: true };
    } catch (error: any) {
        console.error("Error deleting scheduled maintenance:", error);
        return { success: false, error: error.message };
    }
}

export async function saveInformeTecnico(data: InformeTecnicoData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = InformeTecnicoDataSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }

    const counterRef = doc(db, 'counters', 'informesTecnicosConsecutivo');
    let consecutivoFormattedForToast = 'N/A';

    try {
        const newInformeId = await runTransaction(db, async (transaction) => {
            const counterSnap = await transaction.get(counterRef);
            let nextValue = 1;
            if (counterSnap.exists()) {
                nextValue = (counterSnap.data().currentValue || 0) + 1;
            }

            const consecutivo = `INF-TEC-${String(nextValue).padStart(5, '0')}`;
            consecutivoFormattedForToast = consecutivo;

            const payload = {
                ...validation.data,
                consecutivo: consecutivo,
                fechaCreacion: Timestamp.now(),
            };

            const newInformeRef = doc(collection(db, 'informesTecnicos'));
            transaction.set(newInformeRef, payload);

            if (counterSnap.exists()) {
                transaction.update(counterRef, { currentValue: nextValue });
            } else {
                transaction.set(counterRef, { currentValue: nextValue });
            }

            return newInformeRef.id;
        });

        revalidatePath('/gestion-actas/informe-tecnico/historial');
        return { id: newInformeId, consecutivoPlaceholder: consecutivoFormattedForToast };

    } catch (error: any) {
        console.error("Error saving informe tecnico:", error);
        return { error: `Failed to save informe. Details: ${error.message}` };
    }
}

export async function getInformesTecnicos(): Promise<(InformeTecnicoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'informesTecnicos');
    const q = query(collectionRef, orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fechaInforme: (data.fechaInforme as Timestamp)?.toDate(),
        fechaEntregaEquipo: (data.fechaEntregaEquipo as Timestamp)?.toDate(),
        fechaHoraEvento: (data.fechaHoraEvento as Timestamp)?.toDate(),
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
      } as InformeTecnicoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching informes tecnicos: ", error);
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
        fechaInforme: (data.fechaInforme as Timestamp)?.toDate(),
        fechaEntregaEquipo: (data.fechaEntregaEquipo as Timestamp)?.toDate(),
        fechaHoraEvento: (data.fechaHoraEvento as Timestamp)?.toDate(),
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
      } as InformeTecnicoData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching informe tecnico: ", error);
    return null;
  }
}


export async function saveViatico(data: ViaticosData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = ViaticosDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Viaticos validation failed:", validation.error.format());
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const counterRef = doc(db, 'counters', 'viaticosConsecutivo');
  let consecutivoPlaceholder = 'N/A';

  try {
    const newViaticoId = await runTransaction(db, async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      let nextValue = 1;
      if (counterSnap.exists()) {
        nextValue = (counterSnap.data().currentValue || 0) + 1;
      }
      const consecutivo = `VIAT-${String(nextValue).padStart(5, '0')}`;
      consecutivoPlaceholder = consecutivo;
      
      const payload = {
        ...validation.data,
        consecutivo: consecutivo,
        fecha: validation.data.fecha ? Timestamp.fromDate(new Date(validation.data.fecha)) : Timestamp.now(),
        fechaCreacion: Timestamp.now(),
        items: validation.data.items.map(item => ({
            ...item,
            fechaSalida: item.fechaSalida ? Timestamp.fromDate(new Date(item.fechaSalida)) : null,
            fechaRetorno: item.fechaRetorno ? Timestamp.fromDate(new Date(item.fechaRetorno)) : null,
        }))
      };
      
      const newViaticoRef = doc(collection(db, 'viaticos'));
      transaction.set(newViaticoRef, payload);
      
      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextValue });
      } else {
        transaction.set(counterRef, { currentValue: nextValue });
      }
      
      return newViaticoRef.id;
    });

    revalidatePath('/financiera/viaticos/historial');
    revalidatePath('/financiera/viaticos/gestion');
    revalidatePath(`/financiera/viaticos/${newViaticoId}`);
    return { id: newViaticoId, consecutivoPlaceholder };

  } catch (error: any) {
    console.error("Error saving viatico:", error);
    return { error: `Failed to save viatico. Details: ${error.message}` };
  }
}

export async function getViaticos(): Promise<(ViaticosData & { id: string })[]> {
  try {
    const q = query(collection(db, 'viaticos'), orderBy('fechaCreacion', 'desc'));
    const querySnapshot = await getDocs(q);
    const allViaticos = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fecha: (data.fecha as Timestamp)?.toDate(),
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        items: (data.items || []).map((item: any) => ({
          ...item,
          fechaSalida: item.fechaSalida ? (item.fechaSalida as Timestamp).toDate() : null,
          fechaRetorno: item.fechaRetorno ? (item.fechaRetorno as Timestamp).toDate() : null,
        })),
      } as ViaticosData & { id: string };
    });

    return allViaticos;
  } catch (error) {
    console.error("Error fetching processed viaticos:", error);
    return [];
  }
}

export async function getPendingViaticos(): Promise<(ViaticosData & { id: string })[]> {
  try {
    const q = query(
      collection(db, 'viaticos'), 
      where('status', '==', 'Pendiente')
    );
    const querySnapshot = await getDocs(q);
    const viaticos = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        fecha: (data.fecha as Timestamp)?.toDate(),
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        items: (data.items || []).map((item: any) => ({
          ...item,
          fechaSalida: item.fechaSalida ? (item.fechaSalida as Timestamp).toDate() : null,
          fechaRetorno: item.fechaRetorno ? (item.fechaRetorno as Timestamp).toDate() : null,
        })),
      } as ViaticosData & { id: string };
    });
    // Sort manually after fetching
    return viaticos.sort((a, b) => (b.fechaCreacion?.getTime() ?? 0) - (a.fechaCreacion?.getTime() ?? 0));
  } catch (error) {
    console.error("Error fetching pending viaticos:", error);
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
        fecha: (data.fecha as Timestamp)?.toDate(),
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
        items: (data.items || []).map((item: any) => ({
          ...item,
          fechaSalida: item.fechaSalida ? (item.fechaSalida as Timestamp).toDate() : null,
          fechaRetorno: item.fechaRetorno ? (item.fechaRetorno as Timestamp).toDate() : null,
        })),
      } as ViaticosData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching viatico:", error);
    return null;
  }
}

export async function updateViaticoStatus(
  id: string,
  status: ViaticosData['status'],
  autorizaNombre: string,
  autorizaFirma: string,
  rejectionReason?: string
): Promise<{ success: boolean; error?: string }> {
  const docRef = doc(db, 'viaticos', id);
  try {
    const payload: any = { status };
    if (status === 'Aprobado') {
      payload.firmaAutorizaNombre = autorizaNombre;
      payload.firmaAutorizaFirma = autorizaFirma;
    }
    if (status === 'Rechazado') {
      payload.rejectionReason = rejectionReason;
    }
    await updateDoc(docRef, payload);
    revalidatePath('/financiera/viaticos/historial');
    revalidatePath(`/financiera/viaticos/${id}`);
    revalidatePath('/financiera/viaticos/gestion');
    return { success: true };
  } catch (error: any) {
    console.error("Error updating viatico status:", error);
    return { success: false, error: `Failed to update status. Details: ${error.message}` };
  }
}

export async function updateViatico(id: string, data: ViaticosData): Promise<{ success: boolean; error?: string }> {
    const validation = ViaticosDataSchema.safeParse(data);
    if (!validation.success) {
        console.error("Viaticos update validation failed:", validation.error.format());
        return { success: false, error: "Validation failed" };
    }
    
    const docRef = doc(db, 'viaticos', id);
    try {
        const payloadToUpdate = {
            ...validation.data,
            status: 'Pendiente' as const, // Reset status to pending
            rejectionReason: '', // Clear rejection reason
            firmaAutorizaNombre: '', // Clear approval info
            firmaAutorizaFirma: '', // Clear approval info
        };

        await updateDoc(docRef, payloadToUpdate as any);

        revalidatePath('/financiera/viaticos/historial');
        revalidatePath(`/financiera/viaticos/${id}`);
        return { success: true };
    } catch (error: any) {
        console.error("Error updating viatico:", error);
        return { success: false, error: `Failed to update viatico. Details: ${error.message}` };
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

export async function getPlantaPersonal(): Promise<(PlantaPersonalData & { id: string })[]> {
    try {
        const collectionRef = collection(db, 'planta-personal');
        const q = query(collectionRef, orderBy('nombres', 'asc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fechaContrato: (data.fechaContrato as Timestamp)?.toDate(),
                fechaVencimiento: (data.fechaVencimiento as Timestamp)?.toDate(),
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as PlantaPersonalData & { id: string };
        });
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
        if (querySnapshot.empty) {
            return null;
        }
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

export async function savePlantaPersonal(data: PlantaPersonalData): Promise<{ id?: string, error?: string, issues?: ZodIssue[] }> {
    const validation = PlantaPersonalSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }
    
    try {
        const payload = {
            ...validation.data,
            createdAt: Timestamp.now(),
            fechaContrato: validation.data.fechaContrato ? Timestamp.fromDate(new Date(validation.data.fechaContrato)) : null,
            fechaVencimiento: validation.data.fechaVencimiento ? Timestamp.fromDate(new Date(validation.data.fechaVencimiento)) : null,
        };

        const existingQuery = query(collection(db, 'planta-personal'), where('identificacion', '==', payload.identificacion));
        const existingDocs = await getDocs(existingQuery);

        if (!existingDocs.empty) {
            const docRef = existingDocs.docs[0].ref;
            await updateDoc(docRef, payload);
            revalidatePath('/admin/planta-personal');
            return { id: docRef.id };
        } else {
            const docRef = await addDoc(collection(db, 'planta-personal'), payload);
            revalidatePath('/admin/planta-personal');
            return { id: docRef.id };
        }
    } catch (error: any) {
        return { error: `Failed to save personal data. Details: ${error.message}` };
    }
}

export async function importPlantaPersonal(data: PlantaPersonalData[]): Promise<{ success: boolean; error?: string; createdCount?: number; updatedCount?: number; }> {
    const batch = writeBatch(db);
    let createdCount = 0;
    let updatedCount = 0;

    for (const record of data) {
        const validation = PlantaPersonalSchema.safeParse(record);
        if (validation.success) {
            const payload = {
                ...validation.data,
                fechaContrato: validation.data.fechaContrato ? Timestamp.fromDate(new Date(validation.data.fechaContrato)) : null,
                fechaVencimiento: validation.data.fechaVencimiento ? Timestamp.fromDate(new Date(validation.data.fechaVencimiento)) : null,
            };

            const existingQuery = query(collection(db, 'planta-personal'), where('identificacion', '==', payload.identificacion), limit(1));
            const existingDocs = await getDocs(existingQuery);

            if (!existingDocs.empty) {
                const docRef = existingDocs.docs[0].ref;
                batch.update(docRef, payload);
                updatedCount++;
            } else {
                const newDocRef = doc(collection(db, 'planta-personal'));
                batch.set(newDocRef, { ...payload, createdAt: Timestamp.now() });
                createdCount++;
            }
        } else {
            console.warn("Skipping invalid record for import:", validation.error);
        }
    }

    try {
        await batch.commit();
        revalidatePath('/admin/planta-personal');
        return { success: true, createdCount, updatedCount };
    } catch (error: any) {
        console.error("Error importing personal data:", error);
        return { success: false, error: error.message };
    }
}

export async function getPlantaPersonalById(id: string): Promise<(PlantaPersonalData & { id: string }) | null> {
    try {
        const docRef = doc(db, 'planta-personal', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                ...data,
                fechaContrato: (data.fechaContrato as Timestamp)?.toDate(),
                fechaVencimiento: (data.fechaVencimiento as Timestamp)?.toDate(),
            } as PlantaPersonalData & { id: string };
        }
        return null;
    } catch (error) {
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
            fechaContrato: validation.data.fechaContrato ? Timestamp.fromDate(new Date(validation.data.fechaContrato)) : null,
            fechaVencimiento: validation.data.fechaVencimiento ? Timestamp.fromDate(new Date(validation.data.fechaVencimiento)) : null,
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

export async function deleteUserProfile(uid: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'users', uid);
        await deleteDoc(docRef);
        revalidatePath('/admin/users');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function getEncuestaPreguntas(): Promise<(EncuestaPreguntaData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'encuestaPreguntas');
    const q = query(collectionRef, orderBy('createdAt', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return { id: doc.id, ...data } as EncuestaPreguntaData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching survey questions: ", error);
    return [];
  }
}

export async function saveEncuestaPregunta(data: EncuestaPreguntaData): Promise<{ id?: string, error?: string, issues?: ZodIssue[] }> {
    const validation = EncuestaPreguntaSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }
    try {
        const payload = { ...validation.data, createdAt: Timestamp.now() };
        const docRef = await addDoc(collection(db, 'encuestaPreguntas'), payload);
        revalidatePath('/satisfaccion/administracion');
        return { id: docRef.id };
    } catch (error: any) {
        return { error: `Failed to save question. Details: ${error.message}` };
    }
}

export async function updateEncuestaPregunta(id: string, data: EncuestaPreguntaData): Promise<{ success: boolean, error?: string }> {
     const validation = EncuestaPreguntaSchema.safeParse(data);
    if (!validation.success) {
        return { success: false, error: "Validation failed" };
    }
    try {
        const docRef = doc(db, 'encuestaPreguntas', id);
        await updateDoc(docRef, validation.data as any);
        revalidatePath('/satisfaccion/administracion');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteEncuestaPregunta(id: string): Promise<{ success: boolean, error?: string }> {
    try {
        const docRef = doc(db, 'encuestaPreguntas', id);
        await deleteDoc(docRef);
        revalidatePath('/satisfaccion/administracion');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

// Administrative Inventory Actions
export async function saveInventarioProducto(data: InventarioProductoData): Promise<{ id?: string, error?: string, issues?: z.ZodIssue[] }> {
  const validation = InventarioProductoSchema.safeParse(data);
  if (!validation.success) {
    return { error: "Validation failed", issues: validation.error.issues };
  }

  try {
    const payload = {
      ...validation.data,
      createdAt: Timestamp.now(),
    };
    const docRef = await addDoc(collection(db, 'inventarioProductos'), payload);
    revalidatePath('/inventario-admin/productos');
    return { id: docRef.id };
  } catch (error: any) {
    console.error("Error saving admin inventory product:", error);
    return { error: `Failed to save product. Details: ${error.message}` };
  }
}

export async function getInventarioProductos(): Promise<(InventarioProductoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'inventarioProductos');
    const q = query(collectionRef, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as InventarioProductoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching admin inventory products: ", error);
    return [];
  }
}
    
```
  </change>
  <change>
    <file>src/app/inventario-admin/productos/page.tsx</file>
    <content><![CDATA[
"use client";

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { InventarioProductoSchema, type InventarioProductoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, PackagePlus, Package } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { saveInventarioProducto, getInventarioProductos } from '@/lib/actions';

type ProductFormValues = InventarioProductoData;

export default function ProductosPage() {
    const [products, setProducts] = useState<(InventarioProductoData & { id: string })[]>([]);
    const { toast } = useToast();
    const [loadingProducts, setLoadingProducts] = useState(true);
    const [showOtherCategoryInput, setShowOtherCategoryInput] = useState(false);


    const form = useForm<ProductFormValues>({
        resolver: zodResolver(InventarioProductoSchema),
        defaultValues: {
            nombre: '',
            categoria: '',
            unidad: '',
            codigo: '',
            stock: 0,
        },
    });

    const fetchProducts = async () => {
        setLoadingProducts(true);
        const fetchedProducts = await getInventarioProductos();
        setProducts(fetchedProducts);
        setLoadingProducts(false);
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const handleCategoryChange = (value: string) => {
        if (value === 'otra') {
            setShowOtherCategoryInput(true);
            form.setValue('categoria', ''); 
        } else {
            setShowOtherCategoryInput(false);
            form.setValue('categoria', value);
        }
    };

    const onSubmit = async (data: ProductFormValues) => {
        const result = await saveInventarioProducto(data);
        if (result.id) {
            toast({ title: "Producto Registrado", description: `${data.nombre} ha sido añadido al inventario.` });
            form.reset();
            setShowOtherCategoryInput(false);
            await fetchProducts(); // Refresh the list
        } else {
            toast({ title: "Error", description: result.error || "No se pudo registrar el producto", variant: "destructive" });
        }
    };

    return (
        <div className="w-full space-y-6">
            <Card className="bg-[#2a2a2a] border-none text-white">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[#00cccc]">
                        <PackagePlus /> Registro de Producto
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <FormField
                                    control={form.control}
                                    name="nombre"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Nombre del Producto</FormLabel>
                                            <FormControl><Input {...field} className="bg-[#333] border-none" /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="categoria"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Categoría</FormLabel>
                                            <Select onValueChange={handleCategoryChange} defaultValue={field.value}>
                                                <FormControl><SelectTrigger className="bg-[#333] border-none"><SelectValue placeholder="Selecciona..." /></SelectTrigger></FormControl>
                                                <SelectContent>
                                                    <SelectItem value="Oficina">Oficina</SelectItem>
                                                    <SelectItem value="Limpieza">Limpieza</SelectItem>
                                                    <SelectItem value="Alimentos">Alimentos</SelectItem>
                                                    <SelectItem value="Tecnologia">Tecnología</SelectItem>
                                                    <SelectItem value="otra">Otra...</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                {showOtherCategoryInput && (
                                    <FormField
                                        control={form.control}
                                        name="categoria"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Nueva Categoría</FormLabel>
                                                <FormControl><Input {...field} placeholder="Escribe la nueva categoría" className="bg-[#333] border-none" /></FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                )}
                                <FormField
                                    control={form.control}
                                    name="unidad"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Unidad de Medida</FormLabel>
                                            <FormControl><Input placeholder="Ej. Caja, Litro, Unidad" {...field} className="bg-[#333] border-none" /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="codigo"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Código Interno (Opcional)</FormLabel>
                                            <FormControl><Input {...field} className="bg-[#333] border-none"/></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="stock"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Stock Inicial</FormLabel>
                                            <FormControl><Input type="number" min="0" {...field} onChange={e => field.onChange(parseInt(e.target.value, 10) || 0)} className="bg-[#333] border-none" /></FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                             <div className="flex justify-end pt-4">
                                <Button type="submit" disabled={form.formState.isSubmitting} className="bg-[#00aaaa] hover:bg-[#008888]">
                                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Registrar Producto
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>

            <Card className="bg-[#2a2a2a] border-none text-white">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-[#00cccc]"><Package /> Listado de Productos</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow className="border-b border-gray-600 hover:bg-transparent">
                                <TableHead className="text-white">Nombre</TableHead>
                                <TableHead className="text-white">Categoría</TableHead>
                                <TableHead className="text-white">Unidad</TableHead>
                                <TableHead className="text-white">Código</TableHead>
                                <TableHead className="text-right text-white">Stock</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loadingProducts ? (
                                <TableRow><TableCell colSpan={5} className="text-center p-8"><Loader2 className="h-6 w-6 animate-spin mx-auto"/></TableCell></TableRow>
                            ) : products.map(product => (
                                <TableRow key={product.id} className="border-b border-gray-700 hover:bg-transparent">
                                    <TableCell className="font-medium">{product.nombre}</TableCell>
                                    <TableCell>{product.categoria}</TableCell>
                                    <TableCell>{product.unidad}</TableCell>
                                    <TableCell>{product.codigo}</TableCell>
                                    <TableCell className="text-right">{product.stock}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

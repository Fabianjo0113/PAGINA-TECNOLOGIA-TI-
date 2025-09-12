

'use server';

import { db, auth } from '@/lib/firebase';
import { ActaDataSchema, type ActaData, EntregaRetiroActaDataSchema, type EntregaRetiroActaData, RemisionDataSchema, type RemisionData, ProductSchema, type ProductData, OrderSchema, type OrderData, InventarioEquipoSchema, type InventarioEquipoData, type UserProfileData, SatisfaccionMantenimientoSchema, type SatisfaccionMantenimientoData, MantenimientoProgramadoSchema, type MantenimientoProgramadoData, InformeTecnicoDataSchema, type InformeTecnicoData, ViaticosDataSchema, type ViaticosData, UserCourseProgressSchema, type UserCourseProgressData, TelepresenciaEventSchema, type TelepresenciaEventData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, setDoc, updateDoc, where, limit, deleteDoc, writeBatch, arrayUnion, WriteBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { storage } from '@/lib/firebase';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { addMonths, isPast, differenceInDays, parse } from 'date-fns';
import { sendPasswordResetEmail } from 'firebase/auth';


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

export async function findActas(searchTerm: string): Promise<(ActaData & { id: string })[]> {
    if (!searchTerm || searchTerm.trim() === '') {
        return [];
    }
    const term = searchTerm.trim().toLowerCase();
    
    try {
        const actasCollection = collection(db, 'actas');
        const results: Map<string, ActaData & { id: string }> = new Map();

        // Query by serial
        const serialQuery = query(actasCollection, where('serials', 'array-contains', term));
        const serialSnapshot = await getDocs(serialQuery);
        serialSnapshot.forEach(docSnap => {
            if (!results.has(docSnap.id)) {
                results.set(docSnap.id, { id: docSnap.id, ...docSnap.data() as ActaData });
            }
        });
        
        // Query by cedula
        const cedulaQuery = query(actasCollection, where('cedula', '==', term));
        const cedulaSnapshot = await getDocs(cedulaQuery);
        cedulaSnapshot.forEach(docSnap => {
            if (!results.has(docSnap.id)) {
                results.set(docSnap.id, { id: docSnap.id, ...docSnap.data() as ActaData });
            }
        });

        // Query by consecutivo
        const consecutivoQuery = query(actasCollection, where('consecutivo', '==', searchTerm.trim().toUpperCase()));
        const consecutivoSnapshot = await getDocs(consecutivoQuery);
        consecutivoSnapshot.forEach(docSnap => {
            if (!results.has(docSnap.id)) {
                results.set(docSnap.id, { id: docSnap.id, ...docSnap.data() as ActaData });
            }
        });

        // Convert map to array and sort by date
        return Array.from(results.values())
            .map(data => ({
                ...data,
                fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
                fechaMantenimiento: (data.fechaMantenimiento as Timestamp)?.toDate(),
            }))
            .sort((a, b) => (b.fechaCreacion?.getTime() ?? 0) - (a.fechaCreacion?.getTime() ?? 0));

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

export async function updateRemision(id: string, data: Partial<RemisionData>): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
  const docRef = doc(db, 'remisiones', id);
  try {
    await updateDoc(docRef, data);
    revalidatePath('/remisiones/historial');
    revalidatePath(`/remisiones/${id}`);
    return { success: true };
  } catch (error: any) {
    console.error("Error updating remision: ", error);
    return { error: `Failed to update remision. Details: ${error.message}` };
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
): Promise<{ success?: boolean; remisionId?: string; error?: string }> {
    const validation = OrderSchema.shape.status.safeParse(status);
    if (!validation.success) {
        return { error: `Invalid status: ${status}` };
    }

    const orderDocRef = doc(db, 'orders', id);
    let newRemisionId: string | undefined;

    try {
        await runTransaction(db, async (transaction) => {
            const orderSnap = await transaction.get(orderDocRef);
            if (!orderSnap.exists()) {
                throw new Error("Order not found");
            }
            const orderData = orderSnap.data() as OrderData;

            const updatePayload: { status: OrderData['status'], cancellationReason?: string } = { status };

            if (status === 'cancelled') {
                updatePayload.cancellationReason = reason || 'No se especificó un motivo.';
            }

            transaction.update(orderDocRef, updatePayload as any);

            // If status is 'shipped', create a Remision
            if (status === 'shipped') {
                const counterRef = doc(db, 'counters', 'remisionesConsecutivo');
                const counterSnap = await transaction.get(counterRef);
                let nextConsecutivoValue = 1;
                if (counterSnap.exists()) {
                    nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
                }
                const consecutivoFormatted = `REM-${String(nextConsecutivoValue).padStart(5, '0')}`;

                const remisionPayload: Omit<RemisionData, 'id'> = {
                    consecutivo: consecutivoFormatted,
                    fechaSolicitud: new Date(),
                    origen: "e-lab Bodega Principal",
                    destino: `${orderData.shippingAddress.city} - ${orderData.shippingAddress.address}`,
                    tiposItems: { equipos: true, facturas: false, otros: false },
                    elementos: orderData.items.map(item => ({
                        serial: `ORD-${orderData.orderNumber}`, // Use order number as reference
                        cantidad: item.quantity,
                        descripcion: item.name
                    })),
                    observaciones: `Remisión generada automáticamente desde pedido #${orderData.orderNumber}. Despachado por: ${dispatcher.name} (C.C: ${dispatcher.cedula}).`,
                    estado: 'Pendiente',
                    entregaNombre: dispatcher.name,
                    entregaCC: dispatcher.cedula,
                    entregaFirma: '', 
                    recibeNombre: '',
                    recibeCC: '',
                    recibeFirma: '',
                };

                const newRemisionRef = doc(collection(db, 'remisiones'));
                transaction.set(newRemisionRef, remisionPayload);
                newRemisionId = newRemisionRef.id;

                if (counterSnap.exists()) {
                    transaction.update(counterRef, { currentValue: nextConsecutivoValue });
                } else {
                    transaction.set(counterRef, { currentValue: nextConsecutivoValue });
                }
            }
        });

        revalidatePath('/admin/elab/orders');
        revalidatePath(`/admin/elab/orders/${id}`);
        if(status === 'shipped') revalidatePath('/remisiones/historial');
        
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
    const userEmail = auth.currentUser?.email || 'Sistema'; // Fallback
    
    const payload = {
      ...validation.data,
      createdAt: Timestamp.now(),
      fechaCompra: validation.data.fechaCompra ? Timestamp.fromDate(new Date(validation.data.fechaCompra)) : null,
      fechaGarantia: validation.data.fechaGarantia ? Timestamp.fromDate(new Date(validation.data.fechaGarantia)) : null,
      historial: [
        {
          fecha: Timestamp.now(),
          usuario: userEmail,
          descripcion: 'Equipo Creado',
        }
      ]
    };
    
    const docRef = await addDoc(collection(db, 'inventario'), payload);
    revalidatePath('/inventario/general');
    revalidatePath(`/inventario/${data.regional?.toLowerCase()}`);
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
        historial: (data.historial || []).map((h: any) => ({ ...h, fecha: (h.fecha as Timestamp)?.toDate() })),
      } as InventarioEquipoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching inventory items: ", error);
    return [];
  }
}

export async function deleteAllInventario(): Promise<{ success: boolean; error?: string }> {
  try {
    const inventarioCollection = collection(db, 'inventario');
    const querySnapshot = await getDocs(inventarioCollection);
    
    if (querySnapshot.empty) {
      return { success: true };
    }
    
    const batch = writeBatch(db);
    querySnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    revalidatePath('/inventario/general');
    
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting all inventory items: ", error);
    return { success: false, error: `Failed to delete inventory. Details: ${error.message}` };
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

export async function findInventarioByCedula(cedula: string): Promise<(InventarioEquipoData & { id: string })[] | null> {
    if (!cedula || cedula.trim() === '') {
        return null;
    }
    try {
        const inventarioCollection = collection(db, 'inventario');
        const q = query(
            inventarioCollection,
            where('documentoIdentidad', '==', cedula.trim()),
            orderBy('createdAt', 'desc')
        );
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return null;
        }
        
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
        console.error("Error fetching inventory by cedula: ", error);
        return null;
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
                historial: (data.historial || []).map((h: any) => ({ ...h, fecha: (h.fecha as Timestamp)?.toDate() })),
            } as InventarioEquipoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching inventory item: ", error);
        return null;
    }
}

export async function updateInventarioEquipo(id: string, data: InventarioEquipoData, userEmail: string): Promise<{ success?: boolean; error?: string; issues?: ZodIssue[] }> {
    const validation = InventarioEquipoSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }

    const docRef = doc(db, 'inventario', id);
    try {
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
            return { error: "Item not found" };
        }
        const originalData = docSnap.data() as InventarioEquipoData;

        const changes: string[] = [];
        for (const key in data) {
            const typedKey = key as keyof InventarioEquipoData;
            
            const originalValue = originalData[typedKey];
            const newValue = data[typedKey];

            const normalize = (value: any) => {
                if (typeof value === 'string') return value.trim().toLowerCase();
                if (value instanceof Date) return value.getTime();
                if (value && typeof value === 'object' && 'toDate' in value) return (value as Timestamp).toDate().getTime();
                return value;
            }

            const normalizedOriginal = normalize(originalValue);
            const normalizedNew = normalize(newValue);

            if (JSON.stringify(normalizedOriginal) !== JSON.stringify(normalizedNew)) {
                changes.push(`'${key}'`);
            }
        }

        if (changes.length === 0) {
            return { success: true }; // No changes to save
        }
        
        const historyEntry = {
            fecha: Timestamp.now(),
            usuario: userEmail,
            descripcion: `Se actualizaron los campos: ${changes.join(', ')}`,
        };

        const { id: schemaId, createdAt, ...payloadToUpdate } = validation.data;
        
        const updatePayloadWithTimestamps: Record<string, any> = { ...payloadToUpdate };
        if (payloadToUpdate.fechaCompra) {
            const fechaCompraDate = new Date(payloadToUpdate.fechaCompra);
            if (!isNaN(fechaCompraDate.getTime())) {
                updatePayloadWithTimestamps.fechaCompra = Timestamp.fromDate(fechaCompraDate);
            } else {
                updatePayloadWithTimestamps.fechaCompra = null;
            }
        }
        if (payloadToUpdate.fechaGarantia) {
             const fechaGarantiaDate = new Date(payloadToUpdate.fechaGarantia);
            if (!isNaN(fechaGarantiaDate.getTime())) {
                updatePayloadWithTimestamps.fechaGarantia = Timestamp.fromDate(fechaGarantiaDate);
            } else {
                updatePayloadWithTimestamps.fechaGarantia = null;
            }
        }

        updatePayloadWithTimestamps.historial = arrayUnion(historyEntry);
        
        await updateDoc(docRef, updatePayloadWithTimestamps);

        revalidatePath('/inventario/general');
        revalidatePath(`/inventario/${data.regional?.toLowerCase()}`);
        return { success: true };
    } catch (error: any) {
        console.error("Error updating inventory item: ", error);
        return { error: `Failed to update item. Details: ${error.message}` };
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

    const docSnap = querySnapshot.docs[0];
    const data = docSnap.data();
    return {
      id: docSnap.id,
      ...data,
      createdAt: (data.createdAt as Timestamp)?.toDate(),
      fechaCompra: (data.fechaCompra as Timestamp)?.toDate(),
      fechaGarantia: (data.fechaGarantia as Timestamp)?.toDate(),
      historial: (data.historial || []).map((h: any) => ({ ...h, fecha: (h.fecha as Timestamp)?.toDate() })),
    } as InventarioEquipoData & { id: string };
  } catch (error) {
    console.error("Error fetching inventory by serial: ", error);
    return null;
  }
}

export async function saveViatico(data: ViaticosData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = ViaticosDataSchema.safeParse(data);
    if (!validation.success) {
      console.error("Validation failed for Viatico:", validation.error.issues);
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
          items: (validation.data.items || []).map(item => ({
              ...item,
              fechaSalida: item.fechaSalida ? Timestamp.fromDate(new Date(item.fechaSalida)) : null,
              fechaRetorno: item.fechaRetorno ? Timestamp.fromDate(new Date(item.fechaRetorno)) : null,
          }))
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
      console.error("Error saving viatico:", error);
      return { error: `Failed to save viatico. Details: ${error.message}` };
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
          fecha: (data.fecha as Timestamp)?.toDate(),
          fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
          items: (data.items || []).map((item: any) => ({
              ...item,
              fechaSalida: (item.fechaSalida as Timestamp)?.toDate(),
              fechaRetorno: (item.fechaRetorno as Timestamp)?.toDate(),
          }))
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
          fecha: (data.fecha as Timestamp)?.toDate(),
          fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
          items: (data.items || []).map((item: any) => ({
              ...item,
              fechaSalida: (item.fechaSalida as Timestamp)?.toDate(),
              fechaRetorno: (item.fechaRetorno as Timestamp)?.toDate(),
          }))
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
    status: NonNullable<ViaticosData['status']>,
    autorizaNombre: string, 
    autorizaFirma: string,
    rejectionReason?: string
  ): Promise<{ success?: boolean; error?: string }> {
    const docRef = doc(db, 'viaticos', id);
    try {
      const updatePayload: Partial<ViaticosData> = { status };
  
      if (status === 'Aprobado') {
          updatePayload.firmaAutorizaNombre = autorizaNombre;
          updatePayload.firmaAutorizaFirma = autorizaFirma;
      }
      if (status === 'Rechazado') {
          updatePayload.rejectionReason = rejectionReason || 'No se especificó un motivo.';
      }
  
      await updateDoc(docRef, updatePayload);
      revalidatePath('/financiera/viaticos/historial');
      revalidatePath(`/financiera/viaticos/${id}`);
      
      return { success: true };
    } catch (error: any) {
      console.error("Error updating viatico status: ", error);
      return { error: `Failed to update status. Details: ${error.message}` };
    }
  }

  // Acciones para Encuesta de Satisfacción
export async function saveSatisfaccionMantenimiento(data: SatisfaccionMantenimientoData): Promise<{ success?: boolean; id?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = SatisfaccionMantenimientoSchema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }

    const actaRef = doc(db, 'actas', data.actaId);
    
    try {
        // Use a transaction to ensure atomicity
        const newSurveyId = await runTransaction(db, async (transaction) => {
            const actaSnap = await transaction.get(actaRef);
            if (!actaSnap.exists() || actaSnap.data().encuestaCompletada) {
                throw new Error("La encuesta para esta acta ya fue completada o el acta no existe.");
            }
            
            const payload = {
                ...validation.data,
                fechaCreacion: Timestamp.now(),
            };
            const newDocRef = doc(collection(db, 'encuestasSatisfaccion'));
            transaction.set(newDocRef, payload);
            
            transaction.update(actaRef, { encuestaCompletada: true });
            
            return newDocRef.id;
        });

        revalidatePath(`/encuesta/mantenimiento/${data.actaId}`);
        revalidatePath('/admin/reportes/encuestas-satisfaccion');
        return { success: true, id: newSurveyId };

    } catch (error: any) {
        console.error("Error saving satisfaction survey:", error);
        return { error: `Failed to save survey. Details: ${error.message}` };
    }
}

export async function getSatisfaccionMantenimiento(actaId: string): Promise<(SatisfaccionMantenimientoData & { id: string }) | null> {
    try {
        const q = query(collection(db, 'encuestasSatisfaccion'), where('actaId', '==', actaId), limit(1));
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
        } as SatisfaccionMantenimientoData & { id: string };
    } catch (error) {
        console.error("Error fetching satisfaction survey:", error);
        return null;
    }
}

export async function getSatisfaccionSurveys(): Promise<(SatisfaccionMantenimientoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'encuestasSatisfaccion');
    const q = query(collectionRef, orderBy('fechaCreacion', 'desc'));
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

// Acciones para Mantenimientos Programados
export async function saveMantenimientosBatch(tasks: Omit<MantenimientoProgramadoData, 'id'>[]): Promise<{ success: boolean; count: number; error?: string }> {
  if (!tasks || tasks.length === 0) {
    return { success: false, count: 0, error: 'No tasks provided' };
  }

  const batch: WriteBatch = writeBatch(db);

  tasks.forEach(task => {
    const validation = MantenimientoProgramadoSchema.safeParse(task);
    if (validation.success) {
      const docRef = doc(collection(db, 'mantenimientosProgramados'));
      const payload = {
        ...validation.data,
        date: Timestamp.fromDate(new Date(validation.data.date)),
        createdAt: Timestamp.now(),
      };
      batch.set(docRef, payload);
    }
  });

  try {
    await batch.commit();
    revalidatePath('/mantenimiento/cronograma');
    return { success: true, count: tasks.length };
  } catch (error: any) {
    console.error("Error saving batch of scheduled maintenance:", error);
    return { success: false, count: 0, error: error.message };
  }
}

export async function getMantenimientosProgramados(): Promise<(MantenimientoProgramadoData & { id: string })[]> {
  try {
    const collectionRef = collection(db, 'mantenimientosProgramados');
    const q = query(collectionRef, orderBy('date', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        date: (data.date as Timestamp)?.toDate(),
        createdAt: (data.createdAt as Timestamp)?.toDate(),
      } as MantenimientoProgramadoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching scheduled maintenance: ", error);
    return [];
  }
}

export async function updateMantenimientoProgramado(id: string, data: Partial<MantenimientoProgramadoData>): Promise<{ success: boolean; error?: string }> {
    const docRef = doc(db, 'mantenimientosProgramados', id);
    try {
        const payload = { ...data };
        if (data.date) {
            (payload as any).date = Timestamp.fromDate(new Date(data.date));
        }
        await updateDoc(docRef, payload);
        revalidatePath('/mantenimiento/cronograma');
        return { success: true };
    } catch (error: any) {
        console.error("Error updating scheduled maintenance:", error);
        return { success: false, error: error.message };
    }
}

// Acciones para Informe Técnico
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
            const consecutivo = `INF-${String(nextValue).padStart(5, '0')}`;
            consecutivoFormattedForToast = consecutivo;
            const payload = {
                ...validation.data,
                consecutivo,
                fechaCreacion: Timestamp.now(),
                fechaInforme: validation.data.fechaInforme ? Timestamp.fromDate(new Date(validation.data.fechaInforme)) : null,
                fechaEntregaEquipo: validation.data.fechaEntregaEquipo ? Timestamp.fromDate(new Date(validation.data.fechaEntregaEquipo)) : null,
                fechaHoraEvento: validation.data.fechaHoraEvento ? Timestamp.fromDate(new Date(validation.data.fechaHoraEvento)) : null,
            };
            const newDocRef = doc(collection(db, 'informesTecnicos'));
            transaction.set(newDocRef, payload);
            transaction.set(counterRef, { currentValue: nextValue });
            return newDocRef.id;
        });
        revalidatePath('/gestion-actas/informe-tecnico/historial');
        revalidatePath(`/gestion-actas/informe-tecnico/${newInformeId}`);
        return { id: newInformeId, consecutivoPlaceholder: consecutivoFormattedForToast };
    } catch (error: any) {
        console.error("Error saving technical report:", error);
        return { error: `Failed to save report. Details: ${error.message}` };
    }
}

export async function getInformesTecnicos(): Promise<(InformeTecnicoData & { id: string })[]> {
    try {
        const q = query(collection(db, 'informesTecnicos'), orderBy('fechaCreacion', 'desc'));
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
        console.error("Error fetching technical reports:", error);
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
    console.error("Error fetching technical report:", error);
    return null;
  }
}

// User Profile Admin Actions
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

// Telepresencia Actions
export async function saveTelepresenciaEvent(event: TelepresenciaEventData): Promise<{ success: boolean; id?: string; error?: string; conflictError?: boolean; conflictingEvent?: any; }> {
    const validation = TelepresenciaEventSchema.safeParse(event);
    if (!validation.success) {
        return { success: false, error: validation.error.flatten().fieldErrors.end?.[0] || "Validation failed" };
    }

    const { start, end, rooms } = validation.data;
    
    try {
        const eventsRef = collection(db, 'telepresenciaEvents');
        const q = query(eventsRef, 
            where('rooms', 'array-contains-any', rooms),
            where('start', '<', Timestamp.fromDate(end)),
            where('end', '>', Timestamp.fromDate(start))
        );
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            const conflictingEvent = querySnapshot.docs[0].data();
            return {
                success: false,
                conflictError: true,
                error: `Conflicto de horario para la(s) sala(s) seleccionada(s). Ya existe un evento de ${format(conflictingEvent.start.toDate(), 'p')} a ${format(conflictingEvent.end.toDate(), 'p')}.`,
                conflictingEvent: {
                    ...conflictingEvent,
                    start: conflictingEvent.start.toDate().toISOString(),
                    end: conflictingEvent.end.toDate().toISOString()
                }
            };
        }
        
        const payload = {
            ...validation.data,
            start: Timestamp.fromDate(start),
            end: Timestamp.fromDate(end),
            createdAt: Timestamp.now(),
        };
        const docRef = await addDoc(eventsRef, payload);
        revalidatePath('/utilidades/telepresencia');
        return { success: true, id: docRef.id };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function getTelepresenciaEvents(): Promise<(TelepresenciaEventData & { id: string })[]> {
    try {
        const q = query(collection(db, 'telepresenciaEvents'), orderBy('start', 'asc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                start: (data.start as Timestamp).toDate(),
                end: (data.end as Timestamp).toDate(),
                createdAt: (data.createdAt as Timestamp)?.toDate(),
            } as TelepresenciaEventData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching telepresencia events:", error);
        return [];
    }
}

export async function updateTelepresenciaEvent(id: string, event: Partial<TelepresenciaEventData>): Promise<{ success: boolean; error?: string }> {
    const docRef = doc(db, 'telepresenciaEvents', id);
    try {
        const payload = { ...event };
        if (event.start) (payload as any).start = Timestamp.fromDate(new Date(event.start));
        if (event.end) (payload as any).end = Timestamp.fromDate(new Date(event.end));
        await updateDoc(docRef, payload);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteTelepresenciaEvent(id: string): Promise<{ success: boolean; error?: string }> {
    const docRef = doc(db, 'telepresenciaEvents', id);
    try {
        await deleteDoc(docRef);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function generateIcsFile(event: TelepresenciaEventData) {
    try {
        const { createEvents } = await import('ics');
        const icsEvent = {
            start: [event.start.getUTCFullYear(), event.start.getUTCMonth() + 1, event.start.getUTCDate(), event.start.getUTCHours(), event.start.getUTCMinutes()],
            end: [event.end.getUTCFullYear(), event.end.getUTCMonth() + 1, event.end.getUTCDate(), event.end.getUTCHours(), event.end.getUTCMinutes()],
            title: event.title,
            description: event.observation,
            location: event.rooms.join(', '),
            status: 'CONFIRMED' as const,
            busyStatus: 'BUSY' as const,
            organizer: { name: 'Portal de TI', email: 'soporte.ti@mutualser.com' },
            attendees: [
                { name: event.user, email: event.user, rsvp: true, partstat: 'ACCEPTED', role: 'REQ-PARTICIPANT' }
            ]
        };

        return new Promise<{ value?: string; error?: string }>((resolve) => {
            createEvents([icsEvent], (error, value) => {
                if (error) {
                    console.error("Error creating ICS file:", error);
                    resolve({ error: error.message });
                } else {
                    resolve({ value });
                }
            });
        });
    } catch (error: any) {
        console.error("Error importing 'ics':", error);
        return { error: `Failed to generate .ics file. ${error.message}` };
    }
}

export async function importInventarioEquipos(products: InventarioEquipoData[], userEmail: string): Promise<{ success: boolean; importCount: number; updateCount: number; error?: string; }> {
  let importCount = 0;
  let updateCount = 0;
  
  try {
    const batch = writeBatch(db);
    const inventoryRef = collection(db, 'inventario');

    for (const product of products) {
      const validation = InventarioEquipoSchema.safeParse(product);
      if (!validation.success) {
        console.warn("Skipping invalid product during import:", validation.error.issues);
        continue;
      }
      
      const validData = validation.data;

      if (!validData.numeroSerie) {
          console.warn("Skipping product with no serial number:", validData.nombreEquipo);
          continue;
      }
      
      const q = query(inventoryRef, where("numeroSerie", "==", validData.numeroSerie), limit(1));
      const querySnapshot = await getDocs(q);
      
      const historyEntry = {
        fecha: Timestamp.now(),
        usuario: userEmail,
        descripcion: '',
      };
      
      const payload: any = { ...validData };
      
      if (validData.createdAt && !(validData.createdAt instanceof Timestamp)) {
        const createdAtDate = new Date(validData.createdAt);
        if (!isNaN(createdAtDate.getTime())) {
          payload.createdAt = Timestamp.fromDate(createdAtDate);
        } else {
          payload.createdAt = null;
        }
      }
      if(validData.fechaCompra) {
          const parsedDate = new Date(validData.fechaCompra);
          if(!isNaN(parsedDate.getTime())){
              payload.fechaCompra = Timestamp.fromDate(parsedDate);
          } else {
              payload.fechaCompra = null;
          }
      } else {
          payload.fechaCompra = null;
      }

      if(validData.fechaGarantia) {
          const parsedDate = new Date(validData.fechaGarantia);
          if(!isNaN(parsedDate.getTime())){
              payload.fechaGarantia = Timestamp.fromDate(parsedDate);
          } else {
              payload.fechaGarantia = null;
          }
      } else {
          payload.fechaGarantia = null;
      }


      if (querySnapshot.empty) {
        const newDocRef = doc(inventoryRef);
        historyEntry.descripcion = 'Equipo importado y creado por primera vez.';
        payload.createdAt = payload.createdAt || Timestamp.now(); // Set createdAt if not present
        batch.set(newDocRef, { ...payload, historial: [historyEntry] });
        importCount++;
      } else {
        const existingDoc = querySnapshot.docs[0];
        historyEntry.descripcion = 'Equipo actualizado mediante importación masiva.';
        batch.update(existingDoc.ref, { ...payload, historial: arrayUnion(historyEntry) });
        updateCount++;
      }
    }
    
    if (importCount === 0 && updateCount === 0) {
        return { success: true, importCount: 0, updateCount: 0, error: 'No se realizaron cambios. Verifica que los números de serie y los datos sean correctos.' };
    }

    await batch.commit();
    revalidatePath('/inventario/general');
    
    return { success: true, importCount, updateCount };

  } catch (error: any) {
    console.error("Error importing inventory:", error);
    return { success: false, importCount, updateCount, error: `Failed to import inventory. Details: ${error.message}` };
  }
}
    





    

      





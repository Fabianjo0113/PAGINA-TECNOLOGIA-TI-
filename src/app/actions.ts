

'use server';

import { db, auth } from '@/lib/firebase';
import { ActaDataSchema, type ActaData, EntregaRetiroActaDataSchema, type EntregaRetiroActaData, RemisionDataSchema, type RemisionData, ProductSchema, type ProductData, OrderSchema, type OrderData, InventarioEquipoSchema, type InventarioEquipoData, type UserProfileData, SatisfaccionMantenimientoSchema, type SatisfaccionMantenimientoData, MantenimientoProgramadoSchema, type MantenimientoProgramadoData, InformeTecnicoDataSchema, type InformeTecnicoData, ViaticosDataSchema, type ViaticosData, UserCourseProgressSchema, type UserCourseProgressData, TelepresenciaEventSchema, type TelepresenciaEventData, ActaData2Schema, type ActaData2 } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, setDoc, updateDoc, where, limit, deleteDoc, writeBatch, arrayUnion, WriteBatch } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { storage } from '@/lib/firebase';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { addMonths, isPast, differenceInDays, format } from 'date-fns';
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
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
        fechaMantenimiento: (data.fechaMantenimiento as Timestamp)?.toDate()?.toISOString(),
      } as unknown as ActaData & { id: string };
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
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
        fechaMantenimiento: (data.fechaMantenimiento as Timestamp)?.toDate()?.toISOString(),
      } as unknown as ActaData & { id: string };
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
          fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate(),
          fechaMantenimiento: (data.fechaMantenimiento as Timestamp)?.toDate(),
        } as ActaData & { id: string };
      })
      .sort((a, b) => {
        const timeA = a.fechaCreacion?.getTime() ?? 0;
        const timeB = b.fechaCreacion?.getTime() ?? 0;
        return timeB - timeA; // Sort descending (newest first)
      });
    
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
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
      } as unknown as EntregaRetiroActaData & { id: string };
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
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
      } as unknown as EntregaRetiroActaData & { id: string };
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
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
        fechaSolicitud: (data.fechaSolicitud as Timestamp)?.toDate().toISOString(),
      } as unknown as RemisionData & { id: string };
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
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
        fechaSolicitud: (data.fechaSolicitud as Timestamp)?.toDate().toISOString(),
      } as unknown as RemisionData & { id: string };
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
    return { error: "Validation failed", issues: validation.error.issues };
  }

  const docRef = doc(db, 'remisiones', id);
  try {
    const { id: schemaId, consecutivo, fechaCreacion, ...payloadToUpdate } = validation.data;
    const updatePayloadWithTimestamps = {
        ...payloadToUpdate,
        fechaSolicitud: payloadToUpdate.fechaSolicitud ? Timestamp.fromDate(new Date(payloadToUpdate.fechaSolicitud)) : null,
    };
    await updateDoc(docRef, updatePayloadWithTimestamps as any);

    revalidatePath('/remisiones/historial');
    revalidatePath(`/remisiones/${id}`);
    
    return { success: true };
  } catch (error: any) {
    console.error("Error updating remision: ", error);
    return { error: `Failed to update remision. Details: ${error.message}` };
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
        createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
      } as unknown as ProductData & { id: string };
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
        createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
      } as unknown as ProductData & { id: string };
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

export async function importProducts(products: ProductData[]): Promise<{ success: boolean; error?: string; importCount?: number; updateCount?: number; }> {
  const productsCollection = collection(db, 'products');
  const batch = writeBatch(db);
  let importCount = 0;
  let updateCount = 0;

  try {
    for (const product of products) {
      const validation = ProductSchema.safeParse(product);
      if (!validation.success) {
        console.warn("Skipping invalid product row:", validation.error.issues);
        continue;
      }

      const q = query(productsCollection, where("name", "==", product.name), limit(1));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        // Product doesn't exist, create it
        const newProductRef = doc(productsCollection);
        batch.set(newProductRef, {
          ...validation.data,
          createdAt: Timestamp.now()
        });
        importCount++;
      } else {
        // Product exists, update it
        const docRef = querySnapshot.docs[0].ref;
        const { id, createdAt, ...payloadToUpdate } = validation.data;
        batch.update(docRef, payloadToUpdate as any);
        updateCount++;
      }
    }

    await batch.commit();
    revalidatePath('/admin/elab/products');
    revalidatePath('/elab');
    return { success: true, importCount, updateCount };
  } catch (error: any) {
    console.error("Error importing products:", error);
    return { success: false, error: `Failed to import products. Details: ${error.message}` };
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
      const counterSnap = await transaction.get(counterRef);
      const productRefs = validation.data.items.map(item => doc(db, 'products', item.id));
      const productSnaps = await Promise.all(productRefs.map(ref => transaction.get(ref)));
      
      // --- VALIDATION & PREPARATION PHASE ---
      let nextOrderValue = 1;
      if (counterSnap.exists()) {
        nextOrderValue = (counterSnap.data().currentValue || 0) + 1;
      }
      orderNumberFormatted = `ORD-${String(nextOrderValue).padStart(6, '0')}`;
      
      for (let i = 0; i < productSnaps.length; i++) {
        const productSnap = productSnaps[i];
        const item = validation.data.items[i];
        if (!productSnap.exists()) throw new Error(`Producto con ID ${item.id} no encontrado.`);
        const currentStock = productSnap.data().stock;
        if (currentStock < item.quantity) throw new Error(`Stock insuficiente para el producto ${item.name}.`);
      }

      // --- WRITE PHASE ---
      const orderPayload = {
        ...validation.data,
        orderNumber: orderNumberFormatted,
        createdAt: Timestamp.now(),
      };
      const newOrderRef = doc(collection(db, 'orders'));
      transaction.set(newOrderRef, orderPayload);
      
      if (counterSnap.exists()) {
        transaction.update(counterRef, { currentValue: nextOrderValue });
      } else {
        transaction.set(counterRef, { currentValue: nextOrderValue });
      }
      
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
    const constraints = [orderBy('createdAt', 'desc')];
    if (userId) {
        constraints.push(where('userId', '==', userId));
    }
    const q = query(ordersCollection, ...constraints);
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
      } as unknown as OrderData & { id: string };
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
        createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
      } as unknown as OrderData & { id: string };
    }
    return null;
  } catch (error) {
    console.error("Error fetching order: ", error);
    return null;
  }
}

export async function updateOrderStatus(orderId: string, status: OrderData['status'], dispatcherProfile: { name: string; cedula: string }, reason?: string): Promise<{ success: boolean; error?: string; remisionId?: string }> {
    const validation = OrderSchema.shape.status.safeParse(status);
    if (!validation.success) {
      return { success: false, error: `Invalid status: ${status}` };
    }
  
    const orderDocRef = doc(db, 'orders', orderId);
    const remisionCounterRef = doc(db, 'counters', 'remisionesConsecutivo');
  
    try {
      let remisionId: string | undefined = undefined;
      await runTransaction(db, async (transaction) => {
        const orderDoc = await transaction.get(orderDocRef);
        if (!orderDoc.exists()) throw new Error("Order not found.");
        
        const orderData = orderDoc.data() as OrderData;
        const updatePayload: Partial<OrderData> = { status };
  
        if (status === 'cancelled') {
          updatePayload.cancellationReason = reason || 'No se especificó un motivo.';
        }
  
        transaction.update(orderDocRef, updatePayload);
  
        if (status === 'shipped') {
          const counterSnap = await transaction.get(remisionCounterRef);
          let nextConsecutivoValue = 1;
          if (counterSnap.exists()) {
            nextConsecutivoValue = (counterSnap.data().currentValue || 0) + 1;
          }
          const consecutivoFormatted = `REM-${String(nextConsecutivoValue).padStart(5, '0')}`;
          
          const remisionPayload: RemisionData = {
            consecutivo: consecutivoFormatted,
            fechaSolicitud: orderData.createdAt as Date,
            origen: 'Bodega Principal',
            destino: `${orderData.shippingAddress.city}, ${orderData.shippingAddress.department}`,
            tiposItems: { equipos: true, facturas: false, otros: false },
            elementos: orderData.items.map(item => ({
              serial: item.id,
              cantidad: item.quantity,
              descripcion: item.name,
            })),
            observaciones: `Remisión generada automáticamente para pedido #${orderData.orderNumber}.`,
            entregaNombre: dispatcherProfile.name,
            entregaCC: dispatcherProfile.cedula,
            recibeNombre: orderData.shippingAddress.fullName,
            recibeCC: orderData.shippingAddress.cedula,
          };
  
          const newRemisionRef = doc(collection(db, 'remisiones'));
          remisionId = newRemisionRef.id;
          transaction.set(newRemisionRef, remisionPayload);
  
          if (counterSnap.exists()) {
            transaction.update(remisionCounterRef, { currentValue: nextConsecutivoValue });
          } else {
            transaction.set(remisionCounterRef, { currentValue: nextConsecutivoValue });
          }
        }
      });
  
      revalidatePath('/admin/elab/orders');
      revalidatePath(`/admin/elab/orders/${orderId}`);
      if (status === 'shipped') revalidatePath('/remisiones/historial');
  
      return { success: true, remisionId };
    } catch (error: any) {
      console.error("Error updating order status:", error);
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
        createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
        fechaCompra: (data.fechaCompra as Timestamp)?.toDate().toISOString(),
        fechaGarantia: (data.fechaGarantia as Timestamp)?.toDate().toISOString(),
      } as unknown as InventarioEquipoData & { id: string };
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
                createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
                fechaCompra: (data.fechaCompra as Timestamp)?.toDate().toISOString(),
                fechaGarantia: (data.fechaGarantia as Timestamp)?.toDate().toISOString(),
            } as unknown as InventarioEquipoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching inventory item: ", error);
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

    const docSnap = querySnapshot.docs[0];
    const data = docSnap.data();
    return {
      id: docSnap.id,
      ...data,
      createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
      fechaCompra: (data.fechaCompra as Timestamp)?.toDate().toISOString(),
      fechaGarantia: (data.fechaGarantia as Timestamp)?.toDate().toISOString(),
    } as unknown as InventarioEquipoData & { id: string };

  } catch (error) {
    console.error("Error fetching inventory item by serial: ", error);
    return null;
  }
}

export async function findInventarioByCedula(cedula: string): Promise<(InventarioEquipoData & { id: string })[] | null> {
  if (!cedula || cedula.trim() === '') {
    return null;
  }
  try {
    const collectionRef = collection(db, 'inventario');
    const q = query(
      collectionRef,
      where('cedula', '==', cedula.trim())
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
          createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
          fechaCompra: (data.fechaCompra as Timestamp)?.toDate().toISOString(),
          fechaGarantia: (data.fechaGarantia as Timestamp)?.toDate().toISOString(),
        } as unknown as InventarioEquipoData & { id: string };
    });

  } catch (error) {
    console.error("Error fetching inventory items by cedula: ", error);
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
        const updatePayloadWithTimestamps = {
            ...payloadToUpdate,
            fechaCompra: payloadToUpdate.fechaCompra ? Timestamp.fromDate(new Date(payloadToUpdate.fechaCompra)) : null,
            fechaGarantia: payloadToUpdate.fechaGarantia ? Timestamp.fromDate(new Date(payloadToUpdate.fechaGarantia)) : null,
        };
        await updateDoc(docRef, updatePayloadWithTimestamps as any);

        revalidatePath('/inventario');
        revalidatePath(`/inventario/general`); // Revalidate all possible paths
        return { success: true };
    } catch (error: any) {
        console.error("Error updating inventory item: ", error);
        return { error: `Failed to update item. Details: ${error.message}` };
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
                createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
            } as unknown as UserProfileData;
        });
        return users;
    } catch (error) {
        console.error("Error fetching users: ", error);
        return [];
    }
}

export async function findUserByCedula(cedula: string): Promise<UserProfileData | null> {
    if (!cedula?.trim()) return null;
    try {
        const usersCollection = collection(db, 'users');
        const q = query(usersCollection, where("documentoIdentidad", "==", cedula.trim()), limit(1));
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            return null;
        }
        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
        } as unknown as UserProfileData;
    } catch (error) {
        console.error("Error fetching user by cedula:", error);
        return null;
    }
}

export async function getUserProfile(userId: string): Promise<UserProfileData | null> {
  if (!userId) return null;
  try {
    const userDocRef = doc(db, 'users', userId);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      const data = userDocSnap.data();
      return {
        id: userDocSnap.id,
        ...data,
        createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
      } as unknown as UserProfileData;
    }
    return null;
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return null;
  }
}

export async function updateUserProfileByAdmin(userId: string, data: Partial<UserProfileData>): Promise<{ success: boolean; error?: string }> {
    if (!userId) {
        return { success: false, error: 'User ID is required.' };
    }
    try {
        const userDocRef = doc(db, 'users', userId);
        await updateDoc(userDocRef, data);
        revalidatePath(`/admin/users`);
        revalidatePath(`/admin/users/${userId}`);
        return { success: true };
    } catch (error: any) {
        console.error("Error updating user profile by admin: ", error);
        return { success: false, error: `Failed to update profile. Details: ${error.message}` };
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

// ... existing code ...

// Encuesta de Satisfacción Actions
export async function saveSatisfaccionMantenimiento(data: SatisfaccionMantenimientoData): Promise<{ success: boolean; id?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = SatisfaccionMantenimientoSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }

  try {
    const payload = {
      ...validation.data,
      fechaCreacion: Timestamp.now(),
    };
    
    // Add the survey data
    const docRef = await addDoc(collection(db, 'encuestasSatisfaccion'), payload);
    
    // Mark the original acta as completed
    const actaRef = doc(db, 'actas', data.actaId);
    await updateDoc(actaRef, { encuestaCompletada: true });

    revalidatePath(`/actas/${data.actaId}`);
    revalidatePath('/admin/reportes/encuestas-satisfaccion');

    return { success: true, id: docRef.id };
  } catch (error: any) {
    console.error("Error saving satisfaction survey: ", error);
    return { success: false, error: `Failed to save survey. Details: ${error.message}` };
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
        fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
      } as unknown as SatisfaccionMantenimientoData & { id: string };
    });
  } catch (error) {
    console.error("Error fetching satisfaction surveys: ", error);
    return [];
  }
}

export async function getSatisfaccionMantenimiento(actaId: string): Promise<SatisfaccionMantenimientoData | null> {
    try {
        const surveysCollection = collection(db, 'encuestasSatisfaccion');
        const q = query(surveysCollection, where('actaId', '==', actaId), limit(1));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return null;
        }

        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            ...data,
            fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
        } as unknown as SatisfaccionMantenimientoData;
    } catch (error) {
        console.error("Error fetching satisfaction survey by actaId: ", error);
        return null;
    }
}
// Cronograma Actions
export async function saveMantenimientosBatch(tasks: Omit<MantenimientoProgramadoData, 'id' | 'createdAt'>[]): Promise<{ success: boolean; count?: number; error?: string }> {
    const batch = writeBatch(db);
    
    try {
        tasks.forEach(task => {
            const validation = MantenimientoProgramadoSchema.omit({ id: true, createdAt: true }).safeParse(task);
            if (validation.success) {
                const docRef = doc(collection(db, 'mantenimientosProgramados'));
                batch.set(docRef, { 
                    ...validation.data, 
                    date: Timestamp.fromDate(new Date(validation.data.date)),
                    createdAt: Timestamp.now() 
                });
            } else {
                console.warn("Skipping invalid task:", validation.error);
            }
        });
        
        await batch.commit();
        revalidatePath('/mantenimiento/cronograma');
        return { success: true, count: tasks.length };
    } catch (error: any) {
        console.error("Error saving scheduled maintenance batch:", error);
        return { success: false, error: `Failed to save batch. Details: ${error.message}` };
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
                date: (data.date as Timestamp).toDate().toISOString(),
                createdAt: (data.createdAt as Timestamp)?.toDate().toISOString(),
            } as unknown as MantenimientoProgramadoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching scheduled maintenances: ", error);
        return [];
    }
}

export async function updateMantenimientoProgramado(id: string, data: Partial<MantenimientoProgramadoData>): Promise<{ success: boolean; error?: string }> {
    const docRef = doc(db, 'mantenimientosProgramados', id);
    try {
        const payload = { ...data };
        if (payload.date) {
            (payload as any).date = Timestamp.fromDate(new Date(payload.date));
        }
        await updateDoc(docRef, payload);
        revalidatePath('/mantenimiento/cronograma');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: `Failed to update task. Details: ${error.message}` };
    }
}

// User Course Progress Actions
export async function markLessonAsCompleted(userId: string, lessonId: string): Promise<{ success: boolean; error?: string }> {
    if (!userId) return { success: false, error: "User not authenticated." };
    
    const userProgressRef = doc(db, 'userCourseProgress', userId);

    try {
        // Use arrayUnion to add the lessonId to the completedLessons array, avoiding duplicates.
        await setDoc(userProgressRef, {
            completedLessons: arrayUnion(lessonId)
        }, { merge: true });
        
        revalidatePath('/curso-induccion'); // Revalidate the main course page
        return { success: true };
    } catch (error: any) {
        console.error("Error marking lesson as completed:", error);
        return { success: false, error: error.message };
    }
}

export async function getUserCourseProgress(userId: string): Promise<string[]> {
    if (!userId) return [];
    try {
        const userProgressRef = doc(db, 'userCourseProgress', userId);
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

// Informe Tecnico Actions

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

            if (counterSnap.exists()) {
                transaction.update(counterRef, { currentValue: nextValue });
            } else {
                transaction.set(counterRef, { currentValue: nextValue });
            }

            return newDocRef.id;
        });

        revalidatePath('/gestion-actas/informe-tecnico/historial');
        return { id: newInformeId, consecutivoPlaceholder: consecutivoFormattedForToast };

    } catch (error: any) {
        console.error("Error saving informe técnico:", error);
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
                fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
                fechaInforme: (data.fechaInforme as Timestamp)?.toDate().toISOString(),
                fechaEntregaEquipo: (data.fechaEntregaEquipo as Timestamp)?.toDate().toISOString(),
                fechaHoraEvento: (data.fechaHoraEvento as Timestamp)?.toDate().toISOString(),
            } as unknown as InformeTecnicoData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching informes técnicos:", error);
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
                fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
                fechaInforme: (data.fechaInforme as Timestamp)?.toDate().toISOString(),
                fechaEntregaEquipo: (data.fechaEntregaEquipo as Timestamp)?.toDate().toISOString(),
                fechaHoraEvento: (data.fechaHoraEvento as Timestamp)?.toDate().toISOString(),
            } as unknown as InformeTecnicoData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching informe técnico:", error);
        return null;
    }
}
// Viaticos Actions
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
            let nextValue = 1;
            if (counterSnap.exists()) {
                nextValue = (counterSnap.data().currentValue || 0) + 1;
            }
            const consecutivo = `VIAT-${String(nextValue).padStart(5, '0')}`;
            consecutivoFormattedForToast = consecutivo;

            const payload = {
                ...validation.data,
                consecutivo,
                status: 'Pendiente' as const,
                fechaCreacion: Timestamp.now(),
                fecha: validation.data.fecha ? Timestamp.fromDate(new Date(validation.data.fecha)) : Timestamp.now(),
                items: (validation.data.items || []).map(item => ({
                    ...item,
                    fechaSalida: item.fechaSalida ? Timestamp.fromDate(new Date(item.fechaSalida)) : null,
                    fechaRetorno: item.fechaRetorno ? Timestamp.fromDate(new Date(item.fechaRetorno)) : null,
                }))
            };

            const newDocRef = doc(collection(db, 'viaticos'));
            transaction.set(newDocRef, payload);

            if (counterSnap.exists()) {
                transaction.update(counterRef, { currentValue: nextValue });
            } else {
                transaction.set(counterRef, { currentValue: nextValue });
            }

            return newDocRef.id;
        });

        revalidatePath('/financiera/viaticos/historial');
        return { id: newViaticoId, consecutivoPlaceholder: consecutivoFormattedForToast };

    } catch (error: any) {
        console.error("Error saving viatico:", error);
        return { error: `Failed to save viatico. Details: ${error.message}` };
    }
}

export async function getViaticos(): Promise<(ViaticosData & { id: string })[]> {
    try {
        const collectionRef = collection(db, 'viaticos');
        const q = query(collectionRef, orderBy('fechaCreacion', 'desc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                fecha: (data.fecha as Timestamp)?.toDate().toISOString(),
                fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
                items: (data.items || []).map((item: any) => ({
                    ...item,
                    fechaSalida: (item.fechaSalida as Timestamp)?.toDate().toISOString(),
                    fechaRetorno: (item.fechaRetorno as Timestamp)?.toDate().toISOString(),
                }))
            } as unknown as ViaticosData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching viaticos:", error);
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
                fecha: (data.fecha as Timestamp)?.toDate().toISOString(),
                fechaCreacion: (data.fechaCreacion as Timestamp)?.toDate().toISOString(),
                items: (data.items || []).map((item: any) => ({
                    ...item,
                    fechaSalida: (item.fechaSalida as Timestamp)?.toDate().toISOString(),
                    fechaRetorno: (item.fechaRetorno as Timestamp)?.toDate().toISOString(),
                }))
            } as unknown as ViaticosData & { id: string };
        }
        return null;
    } catch (error) {
        console.error("Error fetching viatico:", error);
        return null;
    }
}

export async function updateViaticoStatus(
    viaticoId: string, 
    status: NonNullable<ViaticosData['status']>,
    autorizaNombre?: string,
    autorizaFirma?: string,
    rejectionReason?: string
): Promise<{ success: boolean; error?: string }> {
    const docRef = doc(db, 'viaticos', viaticoId);
    try {
        const updatePayload: Partial<ViaticosData> = { status };

        if (status === 'Aprobado') {
            updatePayload.firmaAutorizaNombre = autorizaNombre;
            updatePayload.firmaAutorizaFirma = autorizaFirma;
        } else if (status === 'Rechazado') {
            updatePayload.rejectionReason = rejectionReason;
        }

        await updateDoc(docRef, updatePayload as any);
        revalidatePath('/financiera/viaticos/historial');
        revalidatePath(`/financiera/viaticos/${viaticoId}`);
        return { success: true };
    } catch (error: any) {
        console.error("Error updating viatico status: ", error);
        return { success: false, error: `Failed to update status. Details: ${error.message}` };
    }
}

// ... Telepresencia and Acta2 functions
export async function saveTelepresenciaEvent(data: TelepresenciaEventData): Promise<{ success: boolean; error?: string; issues?: ZodIssue[], conflictError?: boolean, conflictingEvent?: TelepresenciaEventData }> {
  const validation = TelepresenciaEventSchema.safeParse(data);
  if (!validation.success) {
    return { success: false, error: "Validation failed", issues: validation.error.issues };
  }

  const { rooms, start, end } = validation.data;
  const newStart = new Date(start);
  const newEnd = new Date(end);

  const eventsCollection = collection(db, 'telepresenciaEvents');
  const q = query(eventsCollection, where("rooms", "array-contains-any", rooms));
  
  const querySnapshot = await getDocs(q);
  const conflictingEvent = querySnapshot.docs.find(doc => {
      const event = doc.data() as TelepresenciaEventData;
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      return (newStart < eventEnd && newEnd > eventStart);
  });

  if (conflictingEvent) {
    const conflictingData = conflictingEvent.data() as TelepresenciaEventData;
      return { 
        success: false, 
        conflictError: true,
        conflictingEvent: {
            ...conflictingData,
            start: new Date(conflictingData.start).toISOString(),
            end: new Date(conflictingData.end).toISOString(),
        },
        error: `La sala ya está reservada de ${format(new Date(conflictingData.start), 'p')} a ${format(new Date(conflictingData.end), 'p')} por ${conflictingData.user}.` 
      };
  }

  try {
    await addDoc(eventsCollection, validation.data);
    revalidatePath('/utilidades/telepresencia');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: `Failed to save event. Details: ${error.message}` };
  }
}

export async function getTelepresenciaEvents(): Promise<(TelepresenciaEventData & { id: string })[]> {
    try {
        const eventsCollection = collection(db, 'telepresenciaEvents');
        const q = query(eventsCollection, orderBy('start', 'asc'));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                start: (data.start as Timestamp).toDate().toISOString(),
                end: (data.end as Timestamp).toDate().toISOString(),
            } as unknown as TelepresenciaEventData & { id: string };
        });
    } catch (error) {
        console.error("Error fetching telepresence events:", error);
        return [];
    }
}

export async function updateTelepresenciaEvent(id: string, data: Partial<TelepresenciaEventData>): Promise<{ success: boolean; error?: string }> {
  try {
    const docRef = doc(db, 'telepresenciaEvents', id);
    await updateDoc(docRef, data);
    revalidatePath('/utilidades/telepresencia');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteTelepresenciaEvent(id: string): Promise<{ success: boolean; error?: string }> {
    try {
        const docRef = doc(db, 'telepresenciaEvents', id);
        await deleteDoc(docRef);
        revalidatePath('/utilidades/telepresencia');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function generateIcsFile(event: TelepresenciaEventData): Promise<{ value?: string; error?: string }> {
    try {
        const ics = await import('ics');
        const eventAttributes = {
            title: event.title,
            start: new Date(event.start).toISOString().split('.')[0].replace(/[-:]/g, ''),
            end: new Date(event.end).toISOString().split('.')[0].replace(/[-:]/g, ''),
            description: event.observation,
            location: event.rooms.join(', '),
            organizer: { name: 'Soporte TI', email: 'soporteti.mutualser@gmail.com' },
            attendees: [{ name: event.user.split('@')[0], email: event.user, rsvp: true }]
        };

        const { error, value } = ics.createEvent(eventAttributes as any); // Cast to any to bypass type issues with ics library
        if (error) {
            throw error;
        }
        return { value };
    } catch (e) {
        console.error("Error generating ICS file:", e);
        return { error: (e as Error).message };
    }
}

export async function saveActa2(data: ActaData2): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
    const validation = ActaData2Schema.safeParse(data);
    if (!validation.success) {
        return { error: "Validation failed", issues: validation.error.issues };
    }

    const counterRef = doc(db, 'counters', 'actasConsecutivo2');
    let consecutivoFormattedForToast = 'N/A';

    try {
        const newActaId = await runTransaction(db, async (transaction) => {
            const counterSnap = await transaction.get(counterRef);
            let nextValue = 1;
            if (counterSnap.exists()) {
                nextValue = (counterSnap.data().currentValue || 0) + 1;
            }

            const consecutivo = `ACT2-${String(nextValue).padStart(5, '0')}`;
            consecutivoFormattedForToast = consecutivo;

            const payload = {
                ...validation.data,
                consecutivo,
                fechaCreacion: Timestamp.now(),
                fechaMantenimiento: validation.data.fechaMantenimiento ? Timestamp.fromDate(new Date(validation.data.fechaMantenimiento)) : null,
            };

            const newDocRef = doc(collection(db, 'actas2'));
            transaction.set(newDocRef, payload);

            if (counterSnap.exists()) {
                transaction.update(counterRef, { currentValue: nextValue });
            } else {
                transaction.set(counterRef, { currentValue: nextValue });
            }

            return newDocRef.id;
        });
        
        revalidatePath('/'); // Revalidate where these actas are listed
        return { id: newActaId, consecutivoPlaceholder: consecutivoFormattedForToast };

    } catch (error: any) {
        console.error("Error saving acta2:", error);
        return { error: `Failed to save acta. Details: ${error.message}` };
    }
}

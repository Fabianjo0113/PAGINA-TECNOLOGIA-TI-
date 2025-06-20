
'use server';

import { db } from '@/lib/firebase';
import { ActaDataSchema, type ActaData, EntregaRetiroActaDataSchema, type EntregaRetiroActaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, setDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';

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
      } as ActaData & { id: string };
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error fetching acta: ", error);
    return null;
  }
}

// Placeholder for new Acta de Entrega/Retiro
export async function saveEntregaRetiroActa(data: EntregaRetiroActaData): Promise<{ id?: string; consecutivoPlaceholder?: string; error?: string; issues?: ZodIssue[] }> {
  const validation = EntregaRetiroActaDataSchema.safeParse(data);
  if (!validation.success) {
    console.error("Validation failed for EntregaRetiroActa:", validation.error.issues);
    return { error: "Validation failed", issues: validation.error.issues };
  }

  // TODO: Implement Firestore transaction for saving and generating 'consecutivo'
  // For now, this is a placeholder and will not save to DB.
  console.log("saveEntregaRetiroActa called with validated data:", validation.data);
  // Example:
  // const counterRef = doc(db, 'counters', 'actasEntregaRetiroConsecutivo');
  // ... similar logic to saveActa ...
  // const newActaRef = doc(collection(db, 'actasEntregaRetiro'));

  // Simulate saving for mockup purposes
  // In a real scenario, you would interact with Firestore here.
  // For the mockup, we return a success-like response or an info message.
  
  // This is a placeholder. In a real implementation, you would:
  // 1. Run a Firestore transaction to get the next 'consecutivo'.
  // 2. Save the acta to a new collection (e.g., 'actasEntregaRetiro').
  // 3. Update the counter.
  // 4. Revalidate paths if you have a list page for these actas.

  // For the purpose of this mockup, we'll just log and return an informative message.
  // We are not actually saving to Firestore in this placeholder.
  const mockId = `mock-${Date.now()}`;
  const mockConsecutivo = `AER-MOCK-${String(Math.floor(Math.random()*1000)).padStart(3,'0')}`;

  // return { id: mockId, consecutivoPlaceholder: mockConsecutivo };
   return { error: "La función de guardado para Actas de Entrega/Retiro es una maqueta y no guarda en la base de datos aún." };
}

// TODO: Implement getEntregaRetiroActas and getEntregaRetiroActa in the future if needed


'use server';

import { db } from '@/lib/firebase';
import { ActaDataSchema, type ActaData } from '@/lib/schema';
import { collection, addDoc, getDocs, doc, getDoc, Timestamp, orderBy, query, runTransaction, setDoc, updateDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { ZodIssue } from 'zod';
import { generateActaPdfAsBuffer } from '@/lib/pdfGenerator';
import nodemailer from 'nodemailer';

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

export async function sendActaByEmail(actaId: string, recipientEmail: string, appBaseUrl: string): Promise<{ success: boolean; message: string }> {
  try {
    console.log(`[Email Action] Iniciando envío de acta ${actaId} a ${recipientEmail}`);

    const acta = await getActa(actaId);
    if (!acta) {
      console.error(`[Email Action] Acta con ID ${actaId} no encontrada al intentar enviar correo.`);
      return { success: false, message: `Acta con ID ${actaId} no encontrada.` };
    }

    // Generate PDF using Puppeteer
    console.log(`[Email Action] Generando PDF para acta ${actaId} usando appBaseUrl: ${appBaseUrl}`);
    const pdfBuffer = await generateActaPdfAsBuffer({ actaId, appUrl: appBaseUrl });
    console.log(`[Email Action] PDF generado para acta ${actaId}, tamaño: ${pdfBuffer.length} bytes.`);
    
    const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : actaId;
    const filename = `acta-${safeConsecutivo}.pdf`;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587", 10),
      secure: parseInt(process.env.SMTP_PORT || "587", 10) === 465, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      // debug: true, // Enable SMTP debug output
      // logger: true // Log SMTP connections
    });

    console.log(`[Email Action] Configurando envío de correo desde ${process.env.SMTP_FROM_EMAIL} a ${recipientEmail} para acta ${actaId}`);
    await transporter.sendMail({
      from: process.env.SMTP_FROM_EMAIL,
      to: recipientEmail,
      subject: `Acta de Mantenimiento: ${acta.consecutivo || actaId}`,
      text: `Estimado/a,\n\nAdjunto encontrará el acta de mantenimiento ${acta.consecutivo || actaId}.\n\nSaludos,\nSignEase`,
      html: `<p>Estimado/a,</p><p>Adjunto encontrará el acta de mantenimiento <strong>${acta.consecutivo || actaId}</strong>.</p><p>Saludos,<br/>SignEase</p>`,
      attachments: [
        {
          filename: filename,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    console.log(`[Email Action] Correo enviado exitosamente a ${recipientEmail} para acta ${actaId}`);
    return { success: true, message: `Correo enviado exitosamente a ${recipientEmail}.` };

  } catch (error) {
    console.error(`[Email Action] Error al enviar correo para acta ${actaId} a ${recipientEmail}:`, error);
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido al enviar el correo.';
    // If the error message already contains "Error al generar el PDF", don't prepend it again.
    if (errorMessage.startsWith('Error al generar el PDF:')) {
      return { success: false, message: errorMessage };
    }
    return { success: false, message: `Error al enviar correo: ${errorMessage}` };
  }
}


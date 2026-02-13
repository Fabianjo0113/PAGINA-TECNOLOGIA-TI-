
'use server';

import { db } from '@/lib/firebase';
import { storage } from '@/lib/firebase';
import { ref, uploadString, getDownloadURL, deleteObject } from 'firebase/storage';
import type { Firestore } from 'firebase/firestore';

/**
 * Returns the initialized Firestore instance.
 * This acts as a centralized point for accessing the database,
 * allowing for easier testing, mocking, or switching to a different DB client in the future.
 */
export async function getClientFirestore(): Promise<Firestore> {
    return db;
}


/**
 * Uploads a PDF file (as a Base64 data URI) to Firebase Storage and returns its public download URL.
 * @param {string} pdfDataUri - The PDF content as a Base64-encoded data URI.
 * @param {string} fileName - The desired file name for the uploaded PDF in storage.
 * @returns {Promise<{ url?: string; error?: string }>} An object containing the download URL or an error message.
 */
export async function uploadPdfAndGetUrl(pdfDataUri: string, fileName:string): Promise<{ url?: string; error?: string }> {
  if (!pdfDataUri.startsWith('data:application/pdf;base64,')) {
    return { error: 'Invalid PDF data URI format.' };
  }

  try {
    const storageRef = ref(storage, `generated-pdfs/${fileName}`);
    const snapshot = await uploadString(storageRef, pdfDataUri, 'data_url');
    const downloadUrl = await getDownloadURL(snapshot.ref);
    return { url: downloadUrl };
  } catch (error: any) {
    console.error("Error uploading PDF to Firebase Storage: ", error);
    return { error: `Failed to upload PDF. Details: ${error.message}` };
  }
}

/**
 * Uploads a base64 data URL (e.g., from a signature pad) to Firebase Storage.
 * @param actaId - The ID of the document (acta) this signature belongs to.
 * @param quien - A string identifying who signed (e.g., 'soporte', 'colaborador').
 * @param dataURL - The base64 data URL of the image (e.g., 'data:image/png;base64,...').
 * @returns The public download URL of the uploaded image.
 */
export async function subirFirmaPng(actaId: string, quien: string, dataURL: string): Promise<string> {
    if (!dataURL || !dataURL.startsWith('data:image/png;base64,')) {
        throw new Error("Invalid signature data URL. It must be a base64 encoded PNG image.");
    }
    
    // Use a unique name to avoid overwrites
    const fileName = `${quien}-${Date.now()}.png`;
    const storageRef = ref(storage, `firmas/${actaId}/${fileName}`);
    
    await uploadString(storageRef, dataURL, 'data_url');
    const downloadUrl = await getDownloadURL(storageRef);
    
    return downloadUrl;
}

/**
 * Deletes a file from Firebase Storage from a given URL.
 * @param fileUrl The HTTPS URL of the file to delete.
 * @returns An object indicating success or failure.
 */
export async function deleteFileFromUrl(fileUrl: string): Promise<{ success: boolean; error?: string }> {
    if (!fileUrl) {
        return { success: true }; // Nothing to delete
    }

    try {
        const fileRef = ref(storage, fileUrl);
        await deleteObject(fileRef);
        return { success: true };
    } catch (error: any) {
        // It's often safe to ignore "object-not-found" errors, as the file may have already been deleted.
        if (error.code === 'storage/object-not-found') {
            console.warn(`File not found at ${fileUrl}, but considering deletion successful.`);
            return { success: true };
        }
        console.error(`Failed to delete file at ${fileUrl}:`, error);
        return { success: false, error: error.message };
    }
}

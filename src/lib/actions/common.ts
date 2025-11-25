'use server';

import { db } from '@/lib/firebase';
import { storage } from '@/lib/firebase';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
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

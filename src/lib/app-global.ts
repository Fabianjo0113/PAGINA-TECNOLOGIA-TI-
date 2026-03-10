

"use client";

import { toast } from '@/hooks/use-toast';
import { storage, db } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { doc, updateDoc, arrayUnion, Timestamp } from "firebase/firestore";

// Add QRCode declaration for the global script
declare global {
  const QRCode: any; // To tell TS that QRCode is a global constructor
}

// Función Genérica para Imprimir cualquier sección como PDF Oficial
export function descargarPDFOficial(idElemento: string, nombreArchivo: string) {
    toast({ title: "Función no disponible", description: "La exportación a PDF ha sido deshabilitada.", variant: "default" });
}

// Función para abrir cualquier modal
export function abrirModal(idModal: string) {
    const event = new CustomEvent('toggleModal', { detail: { id: idModal, open: true } });
    window.dispatchEvent(event);
}

// Función para cerrar cualquier modal
export function cerrarModal(idModal: string) {
    const event = new CustomEvent('toggleModal', { detail: { id: idModal, open: false } });
    window.dispatchEvent(event);
}

export function mostrarNotificacion(mensaje: string, tipo: 'success' | 'error' | 'info') {
    const variantMap = {
        success: 'success',
        error: 'destructive',
        info: 'default'
    } as const;

    toast({
        title: tipo.charAt(0).toUpperCase() + tipo.slice(1),
        description: mensaje,
        variant: variantMap[tipo],
    });
}

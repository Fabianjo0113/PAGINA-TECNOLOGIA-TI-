
"use client";

import html2pdf from 'html2pdf.js';

// Función Genérica para Imprimir cualquier sección como PDF Oficial
export function descargarPDFOficial(idElemento: string, nombreArchivo: string) {
    const elemento = document.getElementById(idElemento);

    if (!elemento) {
        alert("Error: No se encuentra el contenido a imprimir.");
        return;
    }

    const opciones = {
        margin: 0,
        filename: nombreArchivo + '.pdf',
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
            scale: 2, 
            useCORS: true, 
            scrollY: 0 
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    };

    // Usamos la librería global html2pdf
    html2pdf().set(opciones).from(elemento).save();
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

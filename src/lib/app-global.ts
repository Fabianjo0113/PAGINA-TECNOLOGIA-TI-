
"use client";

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

// Nota: La función de PDF se moverá al servidor para mayor robustez y seguridad.
// La dependencia de html2pdf se puede mantener por si se necesita en un futuro para
// funcionalidades de cliente menos críticas.

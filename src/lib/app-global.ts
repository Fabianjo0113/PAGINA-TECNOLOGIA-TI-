
"use client";

import html2pdf from 'html2pdf.js';

// Add QRCode declaration for the global script
declare global {
  const QRCode: any; // To tell TS that QRCode is a global constructor
}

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

export function imprimirSticker(id: string, serial: string, modelo: string) {
    // 1. CONFIGURACIÓN
    const EMPRESA = "MUTUAL SER EPS";
    const LOGO_URL = "https://i.ibb.co/VWKHwtkh/logo-mutualser.png";
    
    // 2. CREAR VENTANA POPUP
    const ventana = window.open('', 'PRINT', 'height=400,width=600');
    if (!ventana) {
        alert('No se pudo abrir la ventana de impresión. Revisa si tu navegador está bloqueando las ventanas emergentes.');
        return;
    }
    
    ventana.document.write(`
        <html>
        <head>
            <title>Sticker ${id}</title>
            <style>
                body { margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; height: 100vh; background: #eee; }
                .sticker {
                    width: 300px;
                    height: 180px;
                    background: white;
                    border: 2px solid #000;
                    padding: 10px;
                    box-sizing: border-box;
                    display: flex;
                    flex-direction: row;
                    align-items: center;
                    font-family: Arial, sans-serif;
                    position: relative;
                }
                .qr-zone { width: 100px; height: 100px; margin-right: 15px; display: flex; align-items: center; justify-content: center; }
                .info-zone { flex: 1; display: flex; flex-direction: column; justify-content: center; }
                .logo { max-width: 100%; max-height: 30px; margin-bottom: 5px; object-fit: contain; }
                .titulo { font-size: 8px; text-transform: uppercase; color: #555; letter-spacing: 1px; }
                .placa-grande { font-size: 24px; font-weight: 900; color: #000; margin: 2px 0; }
                .serial { font-size: 10px; font-family: monospace; margin-bottom: 5px; }
                .footer-text { font-size: 7px; color: #666; margin-top: 5px; font-style: italic; }
                @media print {
                    body { background: white; display: block; }
                    .sticker { border: none; page-break-inside: avoid; }
                    @page { margin: 0; size: auto; }
                }
            </style>
        </head>
        <body>
            <div class="sticker">
                <div id="qrcode" class="qr-zone"></div>
                <div class="info-zone">
                    <img src="${LOGO_URL}" class="logo">
                    <div class="titulo">ACTIVO FIJO</div>
                    <div class="placa-grande">${id}</div>
                    <div class="serial">S/N: ${serial}</div>
                    <div style="font-size:9px; font-weight:bold;">${modelo.substring(0, 15)}</div>
                    <div class="footer-text">Propiedad de ${EMPRESA}<br>No retirar esta etiqueta.</div>
                </div>
            </div>
            <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>
            <script>
                new QRCode(document.getElementById("qrcode"), {
                    text: "Placa: ${id}\\nSerial: ${serial}\\nModelo: ${modelo}",
                    width: 95,
                    height: 95,
                    colorDark : "#000000",
                    colorLight : "#ffffff",
                    correctLevel : QRCode.CorrectLevel.H
                });
                setTimeout(() => {
                    window.print();
                    window.close();
                }, 500);
            </script>
        </body>
        </html>
    `);
    ventana.document.close();
}


export function mostrarNotificacion(mensaje: string, tipo: 'success' | 'error' | 'info') {
    // ...
}


"use client";

import html2pdf from 'html2pdf.js';

// Add QRCode declaration for the global script
declare global {
  const QRCode: any; // To tell TS that QRCode is a global constructor
  interface Window {
    cerrarQR: () => void;
    imprimirQR: () => void;
  }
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

// FUNCIONES PARA ETIQUETA QR
function cerrarQR() {
    const m = document.getElementById('modalQR');
    if(m) {
        m.style.opacity = '0';
        setTimeout(() => m.remove(), 200);
    }
}

function imprimirQR() {
    const sidebar = document.querySelector('.modal-card');
    if(sidebar) (sidebar as HTMLElement).style.display = 'none';
    
    window.print();
    
    if(sidebar) (sidebar as HTMLElement).style.display = 'flex';
}

// Ensure functions are attached to window for inline HTML onclick
if (typeof window !== 'undefined') {
  window.cerrarQR = cerrarQR;
  window.imprimirQR = imprimirQR;
}

export function generarEtiquetaQR(placa: string, serial: string, modelo: string) {
    // 1. ELIMINAR CUALQUIER QR VIEJO (Por seguridad)
    const existente = document.getElementById('modalQR');
    if(existente) existente.remove();

    // 2. CONTENIDO DEL CÓDIGO
    const contenidoQR = `ACTIVO: ${placa}\nSERIAL: ${serial}\nMODELO: ${modelo}\nPROPIEDAD DE LA EMPRESA`;

    // 3. CREAR EL CONTENEDOR (CON Z-INDEX EXTREMO)
    const divQR = document.createElement('div');
    divQR.id = "modalQR";
    
    // AQUÍ ESTÁ EL TRUCO: z-index 99999 !important
    divQR.style.cssText = `
        position: fixed; 
        top: 0; left: 0; 
        width: 100vw; height: 100vh;
        background: rgba(0,0,0,0.5); 
        z-index: 99999 !important; /* <--- ESTO LO PONE ENCIMA DE TODO */
        display: flex; 
        justify-content: center; 
        align-items: center;
        backdrop-filter: blur(5px); /* Desenfoque elegante del fondo */
    `;

    // 4. EL HTML DE LA TARJETA DEL STICKER
    divQR.innerHTML = `
        <div class="tarjeta-qr" style="background: white; padding: 25px; border-radius: 12px; text-align: center; width: 320px; box-shadow: 0 20px 50px rgba(0,0,0,0.5); position: relative; animation: popIn 0.3s ease;">
            
            <button onclick="cerrarQR()" style="position:absolute; top:10px; right:10px; border:none; background:#f1f1f1; width:30px; height:30px; border-radius:50%; font-weight:bold; cursor:pointer; color:#333;">✕</button>
            
            <h3 style="margin: 0 0 5px 0; color:#1976d2; font-family: sans-serif;">CONTROL DE ACTIVOS</h3>
            <p style="color:#666; font-size:13px; margin-bottom:15px; font-family: sans-serif;">${modelo}</p>
            
            <div id="canvasQR" style="display:flex; justify-content:center; margin-bottom:15px; padding:10px; border:1px dashed #ddd;"></div>
            
            <div style="background:#eee; padding:8px; border-radius:4px; font-family: monospace; font-weight:bold; font-size:18px; letter-spacing:1px;">
                ${placa}
            </div>
            
            <button onclick="imprimirQR()" style="margin-top:20px; width:100%; padding:12px; background:#2ecc71; color:white; border:none; border-radius:6px; font-size:14px; cursor:pointer; font-weight:bold; display:flex; align-items:center; justify-content:center; gap:8px;">
                🖨️ Imprimir Sticker
            </button>
        </div>
        
        <style>
            @keyframes popIn {
                0% { transform: scale(0.8); opacity: 0; }
                100% { transform: scale(1); opacity: 1; }
            }
        </style>
    `;

    // 5. INYECTAR DIRECTAMENTE AL BODY (Para evitar jaulas CSS)
    document.body.appendChild(divQR);

    // 6. GENERAR EL GRÁFICO QR
    setTimeout(() => {
        if (typeof QRCode !== 'undefined') {
            new QRCode(document.getElementById("canvasQR"), {
                text: contenidoQR,
                width: 160,
                height: 160,
                colorDark : "#000000",
                colorLight : "#ffffff",
                correctLevel : QRCode.CorrectLevel.H
            });
        }
    }, 50);
}

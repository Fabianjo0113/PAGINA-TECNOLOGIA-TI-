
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
    if(m) m.remove();
}

function imprimirQR() {
    // Escondemos temporalmente el sidebar para que no salga en la impresión
    const sidebar = document.querySelector('.modal-card');
    if(sidebar) (sidebar as HTMLElement).style.display = 'none';
    
    window.print();
    
    // Lo volvemos a mostrar al terminar
    if(sidebar) (sidebar as HTMLElement).style.display = 'flex';
}

// Ensure functions are attached to window for inline HTML onclick
if (typeof window !== 'undefined') {
  window.cerrarQR = cerrarQR;
  window.imprimirQR = imprimirQR;
}

export function generarEtiquetaQR(placa: string, serial: string, modelo: string) {
    // 1. Limpieza preventiva
    const existente = document.getElementById('modalQR');
    if(existente) existente.remove();

    // 2. Crear el Contenedor (Fondo oscuro transparente)
    const divQR = document.createElement('div');
    divQR.id = "modalQR";
    
    // ESTILOS: Fondo casi transparente (0.05) y Z-Index máximo
    divQR.style.cssText = `
        position: fixed; 
        top: 0; left: 0; 
        width: 100vw; height: 100vh;
        background: rgba(0,0,0,0.05); /* Fondo muy sutil */
        z-index: 99999 !important;
        display: flex; 
        justify-content: center; 
        align-items: center;
        cursor: pointer; /* Manito para indicar que se puede cerrar */
    `;

    // 3. EVENTO PARA CERRAR AL CLIC AFUERA (¡NUEVO!)
    divQR.onclick = function(e) {
        // Si el clic fue directo en el fondo oscuro (divQR) y no en la tarjeta blanca
        if (e.target === divQR) {
            cerrarQR();
        }
    };

    // 4. El HTML de la Tarjeta (Le agregamos 'cursor: default' para no cerrar si das clic adentro)
    divQR.innerHTML = `
        <div class="tarjeta-qr" style="background: white; padding: 30px; border-radius: 12px; text-align: center; width: 320px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); position: relative; cursor: default;">
            
            <button onclick="cerrarQR()" style="position:absolute; top:10px; right:10px; border:none; background:#f1f1f1; width:30px; height:30px; border-radius:50%; font-weight:bold; cursor:pointer; color:#333;">✕</button>
            
            <h5 style="color:#1976d2; margin:0 0 5px 0; font-family:sans-serif; font-size:14px; font-weight:bold;">CONTROL DE ACTIVOS</h5>
            <p style="color:#666; font-size:13px; margin-bottom:15px;">${modelo}</p>
            
            <div id="canvasQR" style="display:flex; justify-content:center; align-items:center; margin: 15px auto; width: 180px; height: 180px;"></div>
            
            <div style="background:#f5f5f5; padding:10px; border-radius:6px; font-family:monospace; font-weight:bold; font-size:20px; letter-spacing:2px; margin-bottom:20px;">
                ${placa}
            </div>
            
            <button onclick="imprimirQR()" style="width:100%; padding:12px; background:#2ecc71; color:white; border:none; border-radius:6px; font-size:14px; font-weight:bold; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:8px;">
                🖨️ Imprimir Sticker
            </button>
        </div>
    `;

    document.body.appendChild(divQR);

    // 5. GENERAR EL GRÁFICO (Con un pequeño retraso para asegurar que el HTML existe)
    setTimeout(() => {
        const contenedor = document.getElementById("canvasQR");
        if (contenedor) {
            contenedor.innerHTML = ""; // Limpiar por si acaso
            
            const contenidoQR = `ACTIVO: ${placa}\nSERIAL: ${serial}\nMODELO: ${modelo}`;

            if (typeof QRCode !== 'undefined') {
                 new QRCode(contenedor, {
                    text: contenidoQR,
                    width: 180,
                    height: 180,
                    colorDark : "#000000",
                    colorLight : "#ffffff",
                    correctLevel : QRCode.CorrectLevel.H
                });
            }
        }
    }, 100); // 100ms de espera es la clave para que aparezca
}

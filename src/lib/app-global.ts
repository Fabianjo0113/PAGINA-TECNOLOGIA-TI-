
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

export function imprimirSticker(pc: any) {
    if (!pc) {
        alert("Error: No se encontró la información del equipo.");
        return;
    }

    const idActivo = pc.placa || pc.activoFijo || pc.id || 'N/A';
    const serial = pc.serial || 'N/A';
    const modelo = pc.modelo || '';
    const perifericos = pc.dispositivosAdicionales || [];

    const EMPRESA = "MUTUAL SER EPS";
    const LOGO_URL = "https://i.ibb.co/VWKHwtkh/logo-mutualser.png";

    // PREPARAR LA LISTA DE PERIFÉRICOS
    let listaPerifericosQR = ""; // Texto para el código QR
    let listaPerifericosVisual = ""; // Texto para leer en el papel
    let contador = 0;

    if (perifericos && perifericos.length > 0) {
        listaPerifericosQR = "\n\n--- ASIGNADOS ---";
        
        perifericos.forEach((p: any) => {
            // Para el QR: Detalle completo
            listaPerifericosQR += `\n• ${p.tipo}: ${p.serial || 'S/N'}`;
            
            // Para el Papel: Solo primeros 2 para no llenar la etiqueta
            if (contador < 2) {
                listaPerifericosVisual += `<div>+ ${p.tipo} (${p.marca || ''})</div>`;
            }
            contador++;
        });

        if (contador > 2) {
            listaPerifericosVisual += `<div>... y ${contador - 2} más.</div>`;
        }
    } else {
        listaPerifericosQR = "\n\n(Sin periféricos asignados)";
        listaPerifericosVisual = "<div>Sin accesorios</div>";
    }

    // DATOS PARA EL CÓDIGO QR
    const textoParaQR = `ACTIVO: ${idActivo}\nS/N: ${serial}\nMODELO: ${modelo}\n${listaPerifericosQR}`;

    // GENERAR VENTANA DE IMPRESIÓN
    const ventana = window.open('', 'PRINT', 'height=400,width=600');
    if (!ventana) {
        alert('No se pudo abrir la ventana de impresión. Revisa si tu navegador está bloqueando las ventanas emergentes.');
        return;
    }
    
    const htmlContent = '<html><head><title>Sticker ' + idActivo + '</title><style>body{margin:0;padding:0;display:flex;justify-content:center;align-items:center;height:100vh;background:#eee}.sticker{width:320px;height:190px;background:white;border:2px solid #000;padding:10px;box-sizing:border-box;display:flex;gap:10px;font-family:Arial,sans-serif;border-radius:8px}.qr-zone{width:95px;display:flex;flex-direction:column;justify-content:center;align-items:center;border-right:1px dashed #ccc;padding-right:10px}.info-zone{flex:1;display:flex;flex-direction:column;justify-content:space-between}.header{border-bottom:2px solid #1976d2;padding-bottom:5px;margin-bottom:5px}.titulo{font-size:9px;color:#888;font-weight:bold;letter-spacing:1px}.placa{font-size:22px;font-weight:900;color:#111;line-height:1;margin:3px 0}.detalles{font-size:10px;color:#333}.row{display:flex;justify-content:space-between;margin-bottom:2px}.label{font-weight:bold;color:#555}.perifericos-box{background:#f4f6f9;border:1px solid #e0e0e0;border-radius:4px;padding:4px;font-size:9px;color:#444;margin-top:5px;height:45px;overflow:hidden}.footer{font-size:7px;text-align:right;color:#999;margin-top:auto}@media print{body{background:white;display:block}.sticker{border:none;page-break-inside:avoid;box-shadow:none}@page{margin:0;size:auto}}</style></head><body><div class="sticker"><div class="qr-zone"><div id="qrcode"></div><div style="font-size:8px;text-align:center;margin-top:5px;font-weight:bold;">ESCANEAR<br>DETALLE</div></div><div class="info-zone"><div class="header"><img src="' + LOGO_URL + '" style="height:25px;"></div><div><div class="titulo">PLACA DE INVENTARIO</div><div class="placa">' + idActivo + '</div><div class="detalles"><div class="row"><span class="label">S/N:</span> <span>' + serial + '</span></div><div class="row"><span class="label">Modelo:</span> <span>' + (modelo || '').substring(0, 18) + '</span></div></div><div class="perifericos-box"><b>INCLUYE:</b>' + listaPerifericosVisual + '</div></div><div class="footer">Propiedad de ' + EMPRESA + ' | Activo Fijo</div></div></div><script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script><script>new QRCode(document.getElementById("qrcode"),{text:' + JSON.stringify(textoParaQR) + ',width:90,height:90,correctLevel:QRCode.CorrectLevel.M});setTimeout(()=>{window.print()},800);<\/script></body></html>';

    ventana.document.write(htmlContent);
    ventana.document.close();
}

export function imprimirStickerPeriferico(tipo: string, marca: string, serial: string, idPadre: string) {
    const EMPRESA = "MUTUAL SER EPS";
    const LOGO_URL = "https://i.ibb.co/VWKHwtkh/logo-mutualser.png";

    const qrText = `TIPO: ${tipo}\nMARCA: ${marca}\nS/N: ${serial}\nPADRE: ${idPadre}`;

    const ventana = window.open('', 'PRINT', 'height=300,width=500');
    if (!ventana) {
        alert('No se pudo abrir la ventana de impresión. Revisa si tu navegador está bloqueando las ventanas emergentes.');
        return;
    }

    const htmlContent = '<html>' +
        '<head>' +
            '<title>Sticker ' + tipo + '</title>' +
            '<style>' +
                'body { margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; height: 100vh; background: #eee; }' +
                '.sticker { width: 250px; height: 140px; background: white; border: 1px dashed #333; padding: 8px; box-sizing: border-box; display: flex; gap: 8px; font-family: Arial, sans-serif; border-radius: 4px; }' +
                '.qr-zone { width: 80px; display: flex; justify-content: center; align-items: center; border-right: 1px solid #eee; padding-right: 5px; }' +
                '.info-zone { flex: 1; display: flex; flex-direction: column; justify-content: space-between; }' +
                '.tipo-header { font-size: 10px; font-weight: bold; text-transform: uppercase; color: #1976d2; border-bottom: 1px solid #eee; padding-bottom: 2px; }' +
                '.datos-serial { font-size: 14px; font-weight: 900; color: #000; word-break: break-all; margin: 5px 0; }' +
                '.datos-secundarios { font-size: 9px; color: #555; }' +
                '.padre-badge { background: #f0f0f0; border-radius: 3px; padding: 2px 4px; font-size: 8px; margin-top: auto; text-align: center; }' +
                '@media print { body { background: white; } .sticker { border: none; } }' +
            '</style>' +
        '</head>' +
        '<body>' +
            '<div class="sticker">' +
                '<div class="qr-zone"><div id="qrcode"></div></div>' +
                '<div class="info-zone">' +
                    '<img src="' + LOGO_URL + '" style="max-height: 20px; align-self: flex-start;">' +
                    '<div class="tipo-header">' + tipo + ' - ' + marca + '</div>' +
                    '<div class="datos-serial">S/N: ' + serial + '</div>' +
                    '<div class="padre-badge">ASIGNADO A: <b>' + idPadre + '</b></div>' +
                '</div>' +
            '</div>' +
            '<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"><\/script>' +
            '<script>' +
                'new QRCode(document.getElementById("qrcode"), {' +
                    'text: ' + JSON.stringify(qrText) + ',' +
                    'width: 75,' +
                    'height: 75,' +
                    'correctLevel : QRCode.CorrectLevel.L' +
                '});' +
                'setTimeout(() => { window.print(); window.close(); }, 500);' +
            '<\/script>' +
        '</body>' +
        '</html>';
    
    ventana.document.write(htmlContent);
    ventana.document.close();
}


export function mostrarNotificacion(mensaje: string, tipo: 'success' | 'error' | 'info') {
    // ...
}

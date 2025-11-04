
"use client";

import { useState } from 'react';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList } from '@/lib/schema';

// Extend the jspdf-autotable types
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDFWithAutoTable;
  lastAutoTable: { finalY: number };
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url.trim())}&output=png`;
        const response = await fetch(proxyUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image from ${url} via proxy. Status: ${response.statusText}`);
            return null;
        }
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (typeof reader.result === 'string') {
                    resolve(reader.result);
                } else {
                    reject(new Error("Failed to read file as Base64."));
                }
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
};

const drawTaskTable = (doc: jsPDFWithAutoTable, title: string, tasks: string[], data: Record<string, { aplica?: boolean; noAplica?: boolean }> | undefined, startY: number) => {
    const head = [[{ content: title, colSpan: 3, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center', fontSize: 9 } }]];
    const body = tasks.map(task => {
        const taskKey = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
        const taskData = data?.[taskKey];
        return [task, taskData?.aplica ? 'X' : '', taskData?.noAplica ? 'X' : ''];
    });

    doc.autoTable({
        startY: startY,
        head: head,
        body: [],
        theme: 'grid',
        styles: {cellPadding: 0.5, lineWidth: 0.1, lineColor: [0,0,0]},
        headStyles: { fontStyle: 'bold' }
    });

    doc.autoTable({
        startY: doc.lastAutoTable.finalY,
        head: [['Descripción', 'APLICA', 'NO APLICA']],
        body: body,
        theme: 'grid',
        headStyles: { fontStyle: 'bold', fillColor: [229, 231, 235], textColor: 0, fontSize: 8, halign: 'center' },
        styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0,0,0] },
        columnStyles: {
            0: { cellWidth: 'auto' },
            1: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
            2: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
        }
    });

    return doc.lastAutoTable.finalY;
};

export default function DynamicMantenimientoPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera un momento.' });

        const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' }) as jsPDFWithAutoTable;
        const margin = 15;
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        let y = margin;
        
        const addHeader = async () => {
            const headerImg = await fetchImageAsBase64("https://i.ibb.co/3y0KP3t4/ECABEZADO-1.png");
            if (headerImg) {
                const imgProps = doc.getImageProperties(headerImg);
                const w = pageWidth;
                const h = (imgProps.height * w) / imgProps.width;
                doc.addImage(headerImg, 'PNG', 0, 0, w, h);
                y = h;
            } else {
                doc.setFontSize(10);
                doc.setFont(undefined, 'bold');
                doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', pageWidth / 2, y, { align: 'center' });
                y += 10;
            }
        };

        const addFooter = (docInstance: jsPDF) => {
            const footerImg = "https://i.ibb.co/DP1q5CPw/PIE-DE-PAGINA-1.png";
            // This is a placeholder, as fetching image for footer on every page is complex.
            // For a single page or if the image is pre-loaded, this would work.
            // In a multi-page scenario, it's better to draw it once at the end if possible, or preload.
            docInstance.setFontSize(8).text('FOR-ADM-03 Versión 03 Aprobado 2022-05-13', pageWidth / 2, pageHeight - 15, { align: 'center' });
            docInstance.text('Aprobó: Junta Directiva', pageWidth / 2, pageHeight - 10, { align: 'center' });
        };
        
        await addHeader();
        y += 5;

        // Date and Consecutivo
        doc.setFontSize(9);
        doc.setFont(undefined, 'normal');
        doc.text(`Fecha Mant.: ${acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento as string), 'PPP', { locale: es }) : 'N/A'}`, margin, y);
        doc.text(`Consecutivo: ${acta.consecutivo || 'N/A'}`, pageWidth - margin, y, { align: 'right' });
        y += 8;

        // User Info Table
        doc.autoTable({
            startY: y,
            head: [[{ content: 'Información del Usuario', styles: { fillColor: [229, 231, 235], textColor: 0, fontStyle: 'bold' } }]],
            body: [
                ['Nombre:', acta.nombreUsuario || ''],
                ['Cédula:', acta.cedula || ''],
                ['Cargo:', acta.cargo || ''],
                ['Sede:', acta.sede || ''],
            ],
            theme: 'grid',
            headStyles: { fontStyle: 'bold', fontSize: 10 },
            bodyStyles: { fontSize: 9, cellPadding: 2 },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 30 } },
            margin: { left: margin, right: margin }
        });
        y = doc.lastAutoTable.finalY + 5;

        // Equipos Table
        doc.autoTable({
            startY: y,
            head: [[{ content: 'Equipos', colSpan: 4, styles: { fillColor: [229, 231, 235], textColor: 0, fontStyle: 'bold' } }]],
            body: [
                ['Tipo', 'Modelo', 'Serial', 'Placa'],
                ...(acta.equipos || []).map(e => [e.tipo, e.modelo, e.serial, e.placa])
            ],
            theme: 'grid',
            headStyles: { fontStyle: 'bold', halign: 'center', fontSize: 9 },
            bodyStyles: { fontSize: 9, cellPadding: 2 },
            margin: { left: margin, right: margin }
        });
        y = doc.lastAutoTable.finalY + 5;

        // Checklist tables
        y = drawTaskTable(doc, 'HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y);
        
        let spaceForNextTable = 120; // Approximate height for next sections
        if (y + spaceForNextTable > pageHeight - 30) {
            addFooter(doc);
            doc.addPage();
            await addHeader();
            y = 45;
        }

        y = drawTaskTable(doc, 'CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y + 5);
        y = drawTaskTable(doc, 'CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y + 5);
        
        spaceForNextTable = 150; // Evidencias + obs + firmas
        if (y + spaceForNextTable > pageHeight - 30) {
            addFooter(doc);
            doc.addPage();
            await addHeader();
            y = 45;
        }

        y = drawTaskTable(doc, 'EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y + 5);

        // Observaciones y Firmas
        doc.autoTable({
            startY: y + 5,
            head: [[{ content: "OBSERVACIONES", styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 30, valign: 'top' } }]],
            theme: 'grid', margin: { left: margin, right: margin }
        });
        y = doc.lastAutoTable.finalY + 10;
        
        const firmaRecibiBase64 = await fetchImageAsBase64(acta.firmaRecibiFirma || '');
        const firmaEntregaBase64 = await fetchImageAsBase64(acta.firmaEntregaFirma || '');
        
        const firmaWidth = (pageWidth - (margin * 2) - 10) / 2;
        const firmaY = y;
        
        const addSignature = (signatureBase64: string | null, name: string, label: string, x: number) => {
            if (signatureBase64) {
                try {
                    const imgProps = doc.getImageProperties(signatureBase64);
                    const aspectRatio = imgProps.height / imgProps.width;
                    const imgHeight = Math.min(25, firmaWidth * aspectRatio);
                    const imgX = x + (firmaWidth - (imgHeight/aspectRatio)) / 2;
                    doc.addImage(signatureBase64, 'PNG', imgX, firmaY, imgHeight/aspectRatio, imgHeight);
                } catch(e) { console.error("Error adding signature image:", e)}
            }
            doc.line(x, firmaY + 30, x + firmaWidth, firmaY + 30);
            doc.text(name, x + firmaWidth / 2, firmaY + 35, { align: 'center', fontSize: 9 });
            doc.text(label, x + firmaWidth / 2, firmaY + 39, { align: 'center', fontSize: 9, fontStyle: 'bold' });
        };

        addSignature(firmaRecibiBase64, acta.firmaRecibiNombre || '', 'Recibí a conformidad', margin);
        addSignature(firmaEntregaBase64, acta.firmaEntregaNombre || '', 'Entregué a conformidad', margin + firmaWidth + 10);
        
        addFooter(doc);

        doc.save(`acta-${acta.consecutivo || 'preview'}.pdf`);
        setIsDownloading(false);
        toast({ title: 'PDF Generado', description: 'El acta se ha descargado correctamente.' });
    };

    return (
        <Button onClick={handleDownload} disabled={isDownloading}>
            {isDownloading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Descargando...
                </>
            ) : (
                <>
                    <Download className="mr-2 h-4 w-4" />
                    Descargar PDF
                </>
            )}
        </Button>
    );
}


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
        // Use a CORS proxy for external images if necessary, but try direct first.
        const response = await fetch(url);
        if (!response.ok) {
            console.error(`CORS-unabled fetch failed for image: ${url}. Status: ${response.statusText}`);
            // Fallback to a CORS proxy if direct fetch fails
            const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
            const proxyResponse = await fetch(proxyUrl);
             if (!proxyResponse.ok) {
                throw new Error(`Failed to fetch image via proxy: ${proxyResponse.statusText}`);
            }
            const blob = await proxyResponse.blob();
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                    if (typeof reader.result === 'string') resolve(reader.result);
                    else reject(new Error("Failed to read file as Base64."));
                };
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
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

const formatDatePart = (date: any, part: 'year' | 'month' | 'day') => {
    if (!date) return ' ';
    try {
        const d = new Date(date);
        if (isNaN(d.getTime())) return ' ';
        if (part === 'year') return format(d, 'yyyy');
        if (part === 'month') return format(d, 'MM');
        if (part === 'day') return format(d, 'dd');
    } catch {
        return ' ';
    }
    return ' ';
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
        headStyles: { fontStyle: 'bold' }
    });

    doc.autoTable({
        startY: doc.lastAutoTable.finalY,
        head: [['Descripción', 'SI', 'NO']],
        body: body,
        theme: 'grid',
        headStyles: { fontStyle: 'bold', fillColor: [229, 231, 235], textColor: 0, fontSize: 9 },
        styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
        columnStyles: {
            0: { cellWidth: 'auto' },
            1: { halign: 'center', cellWidth: 15, fontStyle: 'bold' },
            2: { halign: 'center', cellWidth: 15, fontStyle: 'bold' },
        }
    });

    return doc.lastAutoTable.finalY;
};

export default function DynamicActaPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera un momento.' });

        const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' }) as jsPDFWithAutoTable;
        const margin = 10;
        const pageHeight = doc.internal.pageSize.getHeight();
        const pageWidth = doc.internal.pageSize.getWidth();
        let y = margin;

        const headerImgBase64 = await fetchImageAsBase64("https://i.ibb.co/3y0KP3t4/ECABEZADO-1.png");
        const footerImgBase64 = await fetchImageAsBase64("https://i.ibb.co/DP1q5CPw/PIE-DE-PAGINA-1.png");
        
        const addHeader = (docInstance: jsPDF) => {
            if (headerImgBase64) {
                const imgProps = docInstance.getImageProperties(headerImgBase64);
                const w = pageWidth;
                const h = (imgProps.height * w) / imgProps.width;
                docInstance.addImage(headerImgBase64, 'PNG', 0, 0, w, h);
            }
        };

        const addFooter = (docInstance: jsPDF) => {
            if (footerImgBase64) {
                const imgProps = docInstance.getImageProperties(footerImgBase64);
                const w = pageWidth;
                const h = (imgProps.height * w) / imgProps.width;
                docInstance.addImage(footerImgBase64, 'PNG', 0, pageHeight - h, w, h);
            }
        };
        
        const checkPageBreak = (currentY: number, requiredHeight: number): number => {
            if (currentY + requiredHeight > pageHeight - 20) { // 20 for footer margin
                addFooter(doc);
                doc.addPage();
                addHeader(doc);
                return 25; // New start Y
            }
            return currentY;
        };

        addHeader(doc);
        y = 25;

        doc.setFontSize(10);
        doc.setFont(undefined, 'bold');
        doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', pageWidth / 2, y, { align: 'center' });
        y += 5;
        doc.setFont(undefined, 'normal');

        // Main info tables
        (doc as any).autoTable({
            startY: y,
            body: [
                [
                    { content: 'FECHA', rowSpan: 2, styles: { valign: 'middle', fontStyle: 'bold', fillColor: [243, 244, 246] } },
                    { content: 'AÑO', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                    { content: 'MES', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                    { content: 'DIA', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                ],
                [
                    formatDatePart(acta.fechaMantenimiento, 'year'),
                    formatDatePart(acta.fechaMantenimiento, 'month'),
                    formatDatePart(acta.fechaMantenimiento, 'day'),
                ],
                [{ content: 'Semestre', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.semestre || '', colSpan: 3 }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, halign: 'center', lineWidth: 0.1, lineColor: 0 },
            tableWidth: 60,
            margin: { left: margin },
        });

        const lastYLeft = (doc as any).lastAutoTable.finalY;

        (doc as any).autoTable({
            startY: y,
            body: [
                [{ content: 'Nombre de Usuario:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.nombreUsuario || '', colSpan: 2 }, { content: 'Cedula:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.cedula || '' }],
                [{ content: 'Cargo:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.cargo || '', colSpan: 2 }, { content: 'Nivel:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.nivel || '' }],
                [{ content: 'Sede:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.sede || '' }, { content: 'Piso:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.piso || '' }, { content: 'Tel:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.tel || '' }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, halign: 'left', lineWidth: 0.1, lineColor: 0 },
            columnStyles: { 0: { cellWidth: 30 }, 2: { cellWidth: 15 }, 4: {cellWidth: 10} },
            tableWidth: pageWidth - margin * 2 - 65,
            margin: { left: margin + 65 },
        });

        y = Math.max(lastYLeft, (doc as any).lastAutoTable.finalY) + 2;

        const equiposBody = (acta.equipos || []).map(e => [
            { content: e.tipo?.replace('_', ' ') || '', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
            { content: `Modelo: ${e.modelo || ''}` },
            { content: `Serial: ${e.serial || ''}` },
            { content: `Placa: ${e.placa || ''}` },
        ]);
        
        equiposBody.push([
            { content: 'Componentes', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
            { content: Object.entries(acta.componentes || {}).map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`).join('  '), colSpan: 3 }
        ]);
        equiposBody.push([
             { content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246], valign: 'middle' } },
             { content: acta.novedadEncontrada || '', colSpan: 3, styles: { minCellHeight: 10 } }
        ]);

        doc.autoTable({
            startY: y,
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center', fontSize: 9 } }]],
            body: equiposBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
        });
        y = doc.lastAutoTable.finalY;
        
        // --- PAGE 1 END ---
        
        y = checkPageBreak(y, 100);
        y = drawTaskTable(doc, 'HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y + 2);
        
        y = checkPageBreak(y, 40);
        y = drawTaskTable(doc, 'CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y + 2);
        
        y = checkPageBreak(y, 70);
        y = drawTaskTable(doc, 'CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y + 2);
        
        // --- PAGE 2 START ---
        y = checkPageBreak(y, 150); // check space for evidences, obs, and signatures
        if (y === 25) { // new page was added
          // No need to do anything extra here if the checkPageBreak handles it
        }

        y = drawTaskTable(doc, 'EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y + 2);
        
        doc.autoTable({
            startY: y + 2,
            head: [[{ content: 'OBSERVACIONES', styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center', fontSize: 9 } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 30 } }]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
        });
        y = doc.lastAutoTable.finalY;
        
        const firmaRecibiBase64 = await fetchImageAsBase64(acta.firmaRecibiFirma || '');
        const firmaEntregaBase64 = await fetchImageAsBase64(acta.firmaEntregaFirma || '');
        
        doc.autoTable({
            startY: y + 5,
            body: [
                [
                    { content: firmaRecibiBase64 ? { image: firmaRecibiBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } },
                    { content: firmaEntregaBase64 ? { image: firmaEntregaBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } }
                ],
                [
                    { content: `________________________\n${acta.firmaRecibiNombre || ''}\nRecibí a conformidad`, styles: { halign: 'center', fontStyle: 'bold', fontSize: 8 } },
                    { content: `________________________\n${acta.firmaEntregaNombre || ''}\nEntregué a conformidad`, styles: { halign: 'center', fontStyle: 'bold', fontSize: 8 } }
                ]
            ],
            theme: 'plain',
            styles: { cellPadding: 2, halign: 'center' }
        });
        
        addFooter(doc);

        const pageCount = doc.getNumberOfPages();
        for (let i = 2; i <= pageCount; i++) {
          doc.setPage(i);
          addFooter(doc);
        }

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

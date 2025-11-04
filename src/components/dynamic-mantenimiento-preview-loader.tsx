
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
        styles: {cellPadding: 0.5, lineWidth: 0.1, lineColor: 0},
        headStyles: { fontStyle: 'bold' }
    });

    doc.autoTable({
        startY: doc.lastAutoTable.finalY,
        head: [['Descripción', 'APLICA', 'NO APLICA']],
        body: body,
        theme: 'grid',
        headStyles: { fontStyle: 'bold', fillColor: [229, 231, 235], textColor: 0, fontSize: 8, halign: 'center' },
        styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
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

        const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' }) as jsPDFWithAutoTable;
        const margin = 10;
        const pageHeight = doc.internal.pageSize.getHeight();
        const pageWidth = doc.internal.pageSize.getWidth();
        let y = margin;

        const [headerIcontec, headerIqnet, headerMutual] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/LQrM2Th/image.png"),
            fetchImageAsBase64("https://i.ibb.co/9vj2LWB/image.png"),
            fetchImageAsBase64("https://i.ibb.co/QPF0d1B/logo-mutualser.png")
        ]);

        const addHeader = () => {
          if(headerIcontec) doc.addImage(headerIcontec, 'PNG', 15, 10, 30, 15);
          if(headerIqnet) doc.addImage(headerIqnet, 'PNG', 45, 10, 30, 15);
          if(headerMutual) doc.addImage(headerMutual, 'PNG', pageWidth - margin - 60, 10, 50, 15);
          
          doc.setFontSize(7);
          doc.text('SC-CER812220', 25, 28);
          doc.text('CO-SC-CER812220', 50, 28);

          doc.setFontSize(10);
          doc.setFont(undefined, 'bold');
          doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', pageWidth / 2, 35, { align: 'center' });
          y = 40;
        };
        
        const addFooter = (docInstance: jsPDF) => {
             const footerText = "FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva";
             docInstance.setFontSize(8);
             docInstance.setFont(undefined, 'normal');
             docInstance.text(footerText, pageWidth / 2, pageHeight - 10, { align: 'center' });
        };
        
        addHeader();

        // FECHA/SEMESTRE TABLE
        doc.autoTable({
          startY: y,
          body: [
            [
              { content: 'FECHA', rowSpan: 2, styles: { valign: 'middle', halign: 'center', fontStyle: 'bold', fillColor: [243, 244, 246] } },
              { content: 'AÑO', styles: { fontStyle: 'bold', fillColor: [243, 244, 246], halign: 'center' } },
              { content: 'MES', styles: { fontStyle: 'bold', fillColor: [243, 244, 246], halign: 'center' } },
              { content: 'DIA', styles: { fontStyle: 'bold', fillColor: [243, 244, 246], halign: 'center' } },
            ],
            [
              formatDatePart(acta.fechaMantenimiento, 'year'),
              formatDatePart(acta.fechaMantenimiento, 'month'),
              formatDatePart(acta.fechaMantenimiento, 'day'),
            ],
            [{ content: 'Semestre', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.semestre || '', colSpan: 3 }],
          ],
          theme: 'grid',
          styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
          tableWidth: 60,
          margin: { left: margin },
        });

        const lastYLeft = doc.lastAutoTable.finalY;

        // USER INFO TABLE
        doc.autoTable({
          startY: y,
          body: [
            ['Nombre de Usuario:', acta.nombreUsuario || '', 'Cédula:', acta.cedula || ''],
            ['Cargo:', acta.cargo || '', 'Nivel:', acta.nivel || ''],
            ['Sede:', acta.sede || '', 'Piso:', acta.piso || ''],
            [{ content: 'Teléfono:', colSpan: 1 }, { content: acta.tel || '', colSpan: 3 }],
          ],
          theme: 'grid',
          styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
          columnStyles: {
            0: { fontStyle: 'bold', fillColor: [243, 244, 246], cellWidth: 30 },
            2: { fontStyle: 'bold', fillColor: [243, 244, 246], cellWidth: 15 },
          },
          tableWidth: pageWidth - margin * 2 - 65,
          margin: { left: margin + 65 },
        });
        
        y = Math.max(lastYLeft, doc.lastAutoTable.finalY) + 2;

        // EQUIPOS
        doc.autoTable({
            startY: y,
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center', fontSize: 9 } }]],
            body: (acta.equipos || []).map(e => [
                { content: `${e.tipo || ''}:`, styles: { fontStyle: 'bold' } },
                `Modelo: ${e.modelo || ''}`,
                `Serial: ${e.serial || ''}`,
                `Placa: ${e.placa || ''}`
            ]),
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            columnStyles: { 0: { cellWidth: 25 } }
        });
        y = doc.lastAutoTable.finalY;

        // COMPONENTES Y NOVEDAD
        const componentesText = Object.entries(acta.componentes || {}).map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`).join('  ');
        doc.autoTable({
            startY: y,
            body: [
                [{ content: 'Componentes', styles: { fontStyle: 'bold', cellWidth: 30, fillColor: [243, 244, 246] } }, componentesText],
                [{ content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.novedadEncontrada || '', styles: { minCellHeight: 10 } }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }
        });
        y = doc.lastAutoTable.finalY;

        const checkAndAddPage = (requiredHeight: number) => {
            if (y + requiredHeight > pageHeight - 20) {
                addFooter(doc);
                doc.addPage();
                addHeader();
                y = 40; 
            }
        };

        checkAndAddPage(80);
        y = drawTaskTable(doc, 'HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y + 2);
        
        checkAndAddPage(30);
        y = drawTaskTable(doc, 'CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y + 2);
        
        checkAndAddPage(50);
        y = drawTaskTable(doc, 'CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y + 2);
        
        checkAndAddPage(150); // Space for evidences, obs, and signatures

        y = drawTaskTable(doc, 'EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y + 2);
        
        doc.autoTable({
            startY: y + 2,
            head: [[{ content: 'OBSERVACIONES', styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center', fontSize: 9 } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 30, valign: 'top' } }]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
        });
        y = doc.lastAutoTable.finalY;

        const [firmaRecibiBase64, firmaEntregaBase64] = await Promise.all([
          fetchImageAsBase64(acta.firmaRecibiFirma || ''),
          fetchImageAsBase64(acta.firmaEntregaFirma || '')
        ]);
        
        y += 5;
        const firmaY = y;
        const firmaWidth = (pageWidth - margin * 2 - 10) / 2;
        
        if (firmaRecibiBase64) doc.addImage(firmaRecibiBase64, 'PNG', margin, firmaY, firmaWidth, 25, undefined, 'FAST');
        doc.line(margin, firmaY + 30, margin + firmaWidth, firmaY + 30);
        doc.text(acta.firmaRecibiNombre || '', margin + firmaWidth / 2, firmaY + 35, { align: 'center', fontSize: 8 });
        doc.text('Recibí a conformidad', margin + firmaWidth / 2, firmaY + 39, { align: 'center', fontSize: 8, fontStyle: 'bold' });
        
        if (firmaEntregaBase64) doc.addImage(firmaEntregaBase64, 'PNG', margin + firmaWidth + 10, firmaY, firmaWidth, 25, undefined, 'FAST');
        doc.line(margin + firmaWidth + 10, firmaY + 30, pageWidth - margin, firmaY + 30);
        doc.text(acta.firmaEntregaNombre || '', margin + firmaWidth + 10 + firmaWidth / 2, firmaY + 35, { align: 'center', fontSize: 8 });
        doc.text('Entregué a conformidad', margin + firmaWidth + 10 + firmaWidth / 2, firmaY + 39, { align: 'center', fontSize: 8, fontStyle: 'bold' });
       
        addFooter(doc);
        
        for (let i = 1; i <= doc.getNumberOfPages(); i++) {
            doc.setPage(i);
            if (i > 1) addHeader();
            if (i < doc.getNumberOfPages()) addFooter(doc);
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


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

const drawTaskTable = (doc: jsPDFWithAutoTable, title: string, tasks: string[], data: Record<string, { aplica?: boolean; noAplica?: boolean }> | undefined, startY: number, margin: number, pageWidth: number) => {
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
        headStyles: { fontStyle: 'bold' },
        margin: { left: margin, right: margin }
    });

    doc.autoTable({
        startY: doc.lastAutoTable.finalY,
        head: [['Descripción', 'APLICA', 'NO APLICA']],
        theme: 'grid',
        body: body,
        headStyles: { fontStyle: 'bold', fillColor: [229, 231, 235], textColor: 0, fontSize: 8, halign: 'center' },
        styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
        columnStyles: {
            0: { cellWidth: 'auto' },
            1: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
            2: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
        },
        margin: { left: margin, right: margin }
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
        const margin = 10;
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        
        const [headerImgBase64, footerImgBase64, firmaRecibiBase64, firmaEntregaBase64] = await Promise.all([
          fetchImageAsBase64("https://i.ibb.co/3y0KP3t4/ECABEZADO-1.png"),
          fetchImageAsBase64("https://i.ibb.co/DP1q5CPw/PIE-DE-PAGINA-1.png"),
          fetchImageAsBase64(acta.firmaRecibiFirma || ''),
          fetchImageAsBase64(acta.firmaEntregaFirma || ''),
        ]);

        const addHeaderAndFooter = (docInstance: jsPDFWithAutoTable) => {
            if (headerImgBase64) {
                docInstance.addImage(headerImgBase64, 'PNG', 0, 0, pageWidth, 28);
            }
            if (footerImgBase64) {
                const footerProps = docInstance.getImageProperties(footerImgBase64);
                const w = pageWidth;
                const h = (footerProps.height * w) / footerProps.width;
                docInstance.addImage(footerImgBase64, 'PNG', 0, pageHeight - h, w, h);
            }
        };

        let y = 30;

        const checkAndAddPage = (requiredHeight: number) => {
            if (y + requiredHeight > pageHeight - 15) { // 15 for footer margin
                doc.addPage();
                y = margin;
                addHeaderAndFooter(doc);
                y = 30;
                return true;
            }
            return false;
        };
        
        addHeaderAndFooter(doc);

        doc.setFontSize(10).setFont(undefined, 'bold');
        doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', pageWidth / 2, y, { align: 'center' });
        y += 7;

        // Date and User Info Tables
        const fechaMantenimiento = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento as string) : new Date();
        const year = format(fechaMantenimiento, 'yyyy');
        const month = format(fechaMantenimiento, 'MM');
        const day = format(fechaMantenimiento, 'dd');

        doc.autoTable({
            startY: y,
            body: [
                [{ content: 'FECHA', colSpan: 3, styles: { fontStyle: 'bold', halign: 'center', fillColor: [229, 231, 235] } }],
                [{ content: 'AÑO', styles: { fontStyle: 'bold', halign: 'center', fillColor: [229, 231, 235] } }, { content: 'MES', styles: { fontStyle: 'bold', halign: 'center', fillColor: [229, 231, 235] } }, { content: 'DIA', styles: { fontStyle: 'bold', halign: 'center', fillColor: [229, 231, 235] } }],
                [year, month, day],
                [{ content: 'Semestre', styles: { fontStyle: 'bold', halign: 'left', fillColor: [229, 231, 235] } }, { content: acta.semestre || '', colSpan: 2, styles: { halign: 'center' } }]
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            tableWidth: 50,
            margin: { left: margin }
        });

        const userInfoTableY = y;
        doc.autoTable({
            startY: userInfoTableY,
            body: [
                [{ content: 'Nombre de Usuario:', styles: { fontStyle: 'bold', fillColor: [229, 231, 235] } }, acta.nombreUsuario, { content: 'Cedula:', styles: { fontStyle: 'bold', fillColor: [229, 231, 235] } }, acta.cedula],
                [{ content: 'Cargo:', styles: { fontStyle: 'bold', fillColor: [229, 231, 235] } }, acta.cargo, { content: 'Nivel:', styles: { fontStyle: 'bold', fillColor: [229, 231, 235] } }, acta.nivel],
                [{ content: 'Sede:', styles: { fontStyle: 'bold', fillColor: [229, 231, 235] } }, acta.sede, { content: 'Piso:', styles: { fontStyle: 'bold', fillColor: [229, 231, 235] } }, acta.piso],
                [{ content: 'Teléfono:', styles: { fontStyle: 'bold', fillColor: [229, 231, 235] } }, { content: acta.tel || '', colSpan: 3 }]
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            columnStyles: { 0: { cellWidth: 30 }, 2: { cellWidth: 20 } },
            margin: { left: margin + 55 }
        });

        y = doc.lastAutoTable.finalY + 5;
        
        const componentesText = Object.entries(acta.componentes || {}).map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`).join('   ');
        doc.autoTable({
            startY: y,
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
            body: [
                ...(acta.equipos || []).map(e => [
                    { content: e.tipo.replace('_', ' '), styles: { fontStyle: 'bold', fillColor: [229, 231, 235], cellWidth: 40 } },
                    `Modelo: ${e.modelo || ''}`, `Serial: ${e.serial || ''}`, `Placa: ${e.placa || ''}`
                ]),
                [{ content: 'Componentes', styles: { fontStyle: 'bold', fillColor: [229, 231, 235] } }, { content: componentesText, colSpan: 3 }],
                [{ content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: [229, 231, 235] } }, { content: acta.novedadEncontrada || '', colSpan: 3, styles: { minCellHeight: 10 } }]
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, valign: 'middle' },
            margin: { left: margin, right: margin }
        });
        y = doc.lastAutoTable.finalY;

        const tasksAndObservacionesHeight = 200; // rough estimate
        checkAndAddPage(tasksAndObservacionesHeight);
        
        y = drawTaskTable(doc, 'HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y + 2, margin, pageWidth);
        y = drawTaskTable(doc, 'CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y + 2, margin, pageWidth);
        y = drawTaskTable(doc, 'CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y + 2, margin, pageWidth);
        y = drawTaskTable(doc, 'EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y + 2, margin, pageWidth);

        checkAndAddPage(80); // check for observations and signatures
        
        doc.autoTable({
            startY: y + 2,
            head: [[{ content: 'OBSERVACIONES', styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 30 } }]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        y = doc.lastAutoTable.finalY + 5;
        
        const signatureTableBody = [
            [
                { content: firmaRecibiBase64 ? { image: firmaRecibiBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } },
                { content: firmaEntregaBase64 ? { image: firmaEntregaBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } }
            ],
            [
                { content: `${acta.firmaRecibiNombre || ''}\nRecibí a conformidad`, styles: { halign: 'center', fontStyle: 'bold' } },
                { content: `${acta.firmaEntregaNombre || ''}\nEntregué a conformidad`, styles: { halign: 'center', fontStyle: 'bold' } }
            ]
        ];

        doc.autoTable({
            startY: y,
            body: signatureTableBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            margin: { left: margin, right: margin }
        });
        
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


    
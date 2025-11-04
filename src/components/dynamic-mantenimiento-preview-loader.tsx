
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
        theme: 'grid',
        body: body,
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

const formatDatePart = (date: any, part: 'year' | 'month' | 'day') => {
    if (!date) return ' ';
    try {
        const dateObj = typeof date === 'string' || date instanceof Date ? new Date(date) : date.toDate();
        if (isNaN(dateObj.getTime())) return ' ';
        if (part === 'year') return format(dateObj, 'yyyy');
        if (part === 'month') return format(dateObj, 'MM');
        if (part === 'day') return format(dateObj, 'dd');
    } catch {
        return ' ';
    }
    return ' ';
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
        let y = margin;
        
        const [headerImgBase64, footerImgBase64] = await Promise.all([
          fetchImageAsBase64("https://i.ibb.co/3y0KP3t4/ECABEZADO-1.png"),
          fetchImageAsBase64("https://i.ibb.co/DP1q5CPw/PIE-DE-PAGINA-1.png")
        ]);

        const addHeader = () => {
            if (headerImgBase64) {
                const imgProps = doc.getImageProperties(headerImgBase64);
                const w = pageWidth;
                const h = (imgProps.height * w) / imgProps.width;
                doc.addImage(headerImgBase64, 'PNG', 0, 0, w, h);
                y = h - 5;
            } else {
                y = margin;
            }
        };

        const addFooter = () => {
            if (footerImgBase64) {
                const imgProps = doc.getImageProperties(footerImgBase64);
                const w = pageWidth;
                const h = (imgProps.height * w) / imgProps.width;
                doc.addImage(footerImgBase64, 'PNG', 0, pageHeight - h, w, h);
            }
        };

        const checkSpaceAndAddPage = (neededSpace: number) => {
            if (y + neededSpace > pageHeight - 20) { // 20 for footer margin
              addFooter();
              doc.addPage();
              addHeader();
              y = 45; // Reset y position for new page after header
            }
        }
        
        addHeader();
        
        doc.setFontSize(8);
        doc.setFont(undefined, 'bold');
        doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', pageWidth / 2, y, { align: 'center' });
        y += 5;

        const fechaTableWidth = 60;
        doc.autoTable({
            startY: y,
            head: [[
                { content: 'FECHA', rowSpan: 2, styles: { fontStyle: 'bold', fillColor: [243, 244, 246], valign: 'middle' } },
                { content: 'AÑO', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                { content: 'MES', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } },
                { content: 'DIA', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }
            ]],
            body: [
              [
                formatDatePart(acta.fechaMantenimiento, 'year'), 
                formatDatePart(acta.fechaMantenimiento, 'month'), 
                formatDatePart(acta.fechaMantenimiento, 'day')
              ],
              [{ content: 'Semestre', colSpan: 2, styles: { fontStyle: 'bold', fillColor: [243, 244, 246] } }, { content: acta.semestre || '', colSpan: 2, styles: { halign: 'center' }}]
            ],
            theme: 'grid',
            styles: { fontSize: 9, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            headStyles: { halign: 'center', fontSize: 8 },
            bodyStyles: { halign: 'center' },
            tableWidth: fechaTableWidth,
            margin: { left: margin },
        });

        const infoTableY = y; 

        doc.autoTable({
          startY: infoTableY,
          body: [
            [{content: 'Nombre de Usuario:', styles: {fillColor: [243, 244, 246]}}, acta.nombreUsuario || '', {content: 'Cedula:', styles: {fillColor: [243, 244, 246]}}, acta.cedula || ''],
            [{content: 'Cargo:', styles: {fillColor: [243, 244, 246]}}, acta.cargo || '', {content: 'Nivel:', styles: {fillColor: [243, 244, 246]}}, acta.nivel || ''],
            [{content: 'Sede:', styles: {fillColor: [243, 244, 246]}}, acta.sede || '', {content: 'Piso:', styles: {fillColor: [243, 244, 246]}}, acta.piso || ''],
            [{content: 'Teléfono:', styles: {fillColor: [243, 244, 246]}}, {content: acta.tel || '', colSpan:3}],
          ],
          theme: 'grid',
          styles: { fontSize: 9, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
          columnStyles: {
              0: { fontStyle: 'bold', cellWidth: 30 },
              2: { fontStyle: 'bold', cellWidth: 15 },
          },
          margin: { left: margin + fechaTableWidth + 2 },
      });
      
      y = doc.lastAutoTable.finalY + 2;

      const equiposBody = acta.equipos?.map(eq => [
        {content: `${eq.tipo?.replace('_', ' ')}:`, styles: { fontStyle: 'bold', fillColor: [243, 244, 246]}}, 
        `Modelo: ${eq.modelo}`, 
        `Serial: ${eq.serial}`, 
        `Placa: ${eq.placa}`
      ]) || [];

      doc.autoTable({
          startY: y,
          head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', fontSize: 9 } }]],
          body: [
              ...equiposBody,
              [{content: 'Componentes', styles: { fontStyle: 'bold', fillColor: [243, 244, 246] }}, {content: Object.entries(acta.componentes || {}).map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`).join(' '), colSpan: 3}],
              [{content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: [243, 244, 246], valign: 'top' }}, {content: acta.novedadEncontrada || '', colSpan: 3, styles: {minCellHeight: 10}}]
          ],
          theme: 'grid',
          styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 },
          columnStyles: { 0: { cellWidth: 35 } }
      });
      y = doc.lastAutoTable.finalY;

      checkSpaceAndAddPage(100);
      y = drawTaskTable(doc, 'HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y + 2);
      
      checkSpaceAndAddPage(40);
      y = drawTaskTable(doc, 'CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y + 2);
      
      checkSpaceAndAddPage(60);
      y = drawTaskTable(doc, 'CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y + 2);

      checkSpaceAndAddPage(130);
      
      doc.addPage();
      addHeader();
      y = 45;

      y = drawTaskTable(doc, 'EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y + 2);
        
      doc.autoTable({
          startY: y + 2,
          head: [[{ content: "OBSERVACIONES", styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
          body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 30, valign: 'top' } }]],
          theme: 'grid',
          styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
      });
      y = doc.lastAutoTable.finalY + 10;
      
      const firmaRecibiBase64 = await fetchImageAsBase64(acta.firmaRecibiFirma || '');
      const firmaEntregaBase64 = await fetchImageAsBase64(acta.firmaEntregaFirma || '');
      
      doc.autoTable({
          startY: y,
          body: [
              [
                  { content: firmaRecibiBase64 ? { image: firmaRecibiBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } },
                  { content: firmaEntregaBase64 ? { image: firmaEntregaBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } }
              ],
              [
                  { content: `${acta.firmaRecibiNombre || ''}\nRecibí a conformidad`, styles: { halign: 'center', valign: 'top', cellPadding: {top: 2}, cellWidth: 'wrap' } },
                  { content: `${acta.firmaEntregaNombre || ''}\nEntregué a conformidad`, styles: { halign: 'center', valign: 'top', cellPadding: {top: 2}, cellWidth: 'wrap' } }
              ],
          ],
          theme: 'plain',
          styles: { fontSize: 9, cellPadding: 1, halign: 'center' },
          bodyStyles: { minCellHeight: 30 },
          columnStyles: { 0: { cellWidth: 90 }, 1: { cellWidth: 90 } },
          didDrawCell: (data: any) => {
            if (data.row.index === 0) { // After images
                 doc.setDrawColor(0);
                 const lineY = data.cell.y + data.cell.height + 5;
                 doc.line(data.cell.x + 15, lineY, data.cell.x + data.cell.width - 15, lineY);
            }
          }
      });
      
      addFooter();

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

    

    
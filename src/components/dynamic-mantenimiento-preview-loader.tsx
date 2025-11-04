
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
        styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0,0,0] },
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
        
        const addHeader = async () => {
             const headerImg = await fetchImageAsBase64("https://i.ibb.co/3y0KP3t4/ECABEZADO-1.png");
            if (headerImg) {
                const imgProps = doc.getImageProperties(headerImg);
                const w = pageWidth;
                const h = (imgProps.height * w) / imgProps.width;
                doc.addImage(headerImg, 'PNG', 0, 0, w, h);
                y = h - 5;
            }
        };

        const addFooter = async () => {
            const footerImg = await fetchImageAsBase64("https://i.ibb.co/DP1q5CPw/PIE-DE-PAGINA-1.png");
             if (footerImg) {
                const imgProps = doc.getImageProperties(footerImg);
                const w = pageWidth;
                const h = (imgProps.height * w) / imgProps.width;
                doc.addImage(footerImg, 'PNG', 0, pageHeight - h, w, h);
            }
        };
        
        await addHeader();
        
        doc.setFontSize(8);
        doc.setFont(undefined, 'bold');
        doc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS', pageWidth / 2, y, { align: 'center' });
        y += 5;


        // Info Tables
        const fechaTableWidth = 60;
        doc.autoTable({
            startY: y,
            head: [[
                { content: 'FECHA', styles: { fontStyle: 'bold', fillColor: [226, 232, 240] } },
                { content: 'AÑO', styles: { fontStyle: 'bold', fillColor: [226, 232, 240] } },
                { content: 'MES', styles: { fontStyle: 'bold', fillColor: [226, 232, 240] } },
                { content: 'DIA', styles: { fontStyle: 'bold', fillColor: [226, 232, 240] } }
            ]],
            body: [
              [
                '', 
                formatDatePart(acta.fechaMantenimiento, 'year'), 
                formatDatePart(acta.fechaMantenimiento, 'month'), 
                formatDatePart(acta.fechaMantenimiento, 'day')
              ],
              [{ content: 'Semestre', styles: { fontStyle: 'bold', fillColor: [226, 232, 240] } }, { content: acta.semestre || '', colSpan: 3, styles: { halign: 'center' }}]
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            headStyles: { halign: 'center' },
            bodyStyles: { halign: 'center' },
            tableWidth: fechaTableWidth,
            margin: { left: margin },
        });

        const infoTableY = y; 

        doc.autoTable({
          startY: infoTableY,
          body: [
            ['Nombre de Usuario:', acta.nombreUsuario || '', 'Cédula:', acta.cedula || ''],
            ['Cargo:', acta.cargo || '', 'Nivel:', acta.nivel || ''],
            ['Sede:', acta.sede || '', 'Piso:', acta.piso || ''],
            ['Teléfono:', { content: acta.tel || '', colSpan: 3 }]
          ],
          theme: 'grid',
          styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
          columnStyles: {
              0: { fontStyle: 'bold', cellWidth: 30, fillColor: [226, 232, 240] },
              2: { fontStyle: 'bold', cellWidth: 15, fillColor: [226, 232, 240] },
          },
          margin: { left: margin + fechaTableWidth + 2 },
      });
      
      y = doc.lastAutoTable.finalY + 2;


      // Equipment Table
        doc.autoTable({
          startY: y,
          head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold' } }]],
          body: [
              ...acta.equipos.map(eq => [
                  {content: `${eq.tipo}:`, styles: { fontStyle: 'bold', fillColor: [226, 232, 240]}}, 
                  `Modelo: ${eq.modelo}`, 
                  `Serial: ${eq.serial}`, 
                  `Placa: ${eq.placa}`
              ]),
              [{content: 'Componentes', styles: { fontStyle: 'bold', fillColor: [226, 232, 240] }}, {content: Object.entries(acta.componentes || {}).map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`).join(' '), colSpan: 3}],
              [{content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: [226, 232, 240] }}, {content: acta.novedadEncontrada || '', colSpan: 3}]
          ],
          theme: 'grid',
          styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 },
          columnStyles: { 0: { fontStyle: 'bold', cellWidth: 25 } }
      });
      y = doc.lastAutoTable.finalY;


      // Checklist tables
      const checkSpaceAndAddPage = async (neededSpace: number) => {
        if (y + neededSpace > pageHeight - 30) {
          await addFooter();
          doc.addPage();
          await addHeader();
          y = 45; // Reset y position for new page after header
        }
      }

      await checkSpaceAndAddPage(100);
      y = drawTaskTable(doc, 'HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y + 2);
      
      await checkSpaceAndAddPage(40);
      y = drawTaskTable(doc, 'CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y + 2);
      
      await checkSpaceAndAddPage(60);
      y = drawTaskTable(doc, 'CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y + 2);

      const currentPage = doc.internal.pages.length;
      if(currentPage > 1 && y + 60 > pageHeight - 30) { // check if new page is needed
        await addFooter();
        doc.addPage();
        await addHeader();
        y = 45;
      }
      
      await checkSpaceAndAddPage(60);
      y = drawTaskTable(doc, 'EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y + 2);
        
      await checkSpaceAndAddPage(120); // Space for observations and signatures
      doc.autoTable({
          startY: y + 2,
          head: [[{ content: "OBSERVACIONES", styles: { fillColor: [31, 41, 55], textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
          body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 30, valign: 'top' } }]],
          theme: 'grid',
      });
      y = doc.lastAutoTable.finalY + 5;
      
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
      
      await addFooter();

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

    
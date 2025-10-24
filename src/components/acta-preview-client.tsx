
"use client";

import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { MantenimientoPreview } from './acta/mantenimiento-preview';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey } from '@/lib/schema';


interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

// Add UserOptions interface to jsPDF to use autoTable
declare module 'jspdf' {
    interface jsPDF {
        autoTable: (options: UserOptions) => jsPDF;
        lastAutoTable: { finalY: number };
    }
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url || typeof url !== 'string') return null;
    
    // If it's already a data URI (e.g., from a signature canvas), return it directly
    if (url.startsWith('data:image')) {
        return url;
    }

    try {
        // Use a CORS proxy for external URLs to avoid tainted canvas issues
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image from ${url}. Status: ${response.status}`);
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


export default function ActaPreviewClient({ acta: serializableActa }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const acta: ActaData = {
    ...serializableActa,
    fechaCreacion: serializableActa.fechaCreacion ? new Date(serializableActa.fechaCreacion) : undefined,
    fechaMantenimiento: serializableActa.fechaMantenimiento ? new Date(serializableActa.fechaMantenimiento) : undefined,
  };

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
        const pageHeight = pdf.internal.pageSize.getHeight();
        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 10;
        
        const [headerImgBase64, footerImgBase64] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/3y0KP3t4/ECABEZADO-1.png"),
            fetchImageAsBase64("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png")
        ]);

        const addHeaderAndFooter = (doc: jsPDF) => {
            if (headerImgBase64) {
                const imgProps = doc.getImageProperties(headerImgBase64);
                const aspectRatio = imgProps.height / imgProps.width;
                const pdfWidth = doc.internal.pageSize.getWidth();
                const pdfHeight = (pdfWidth * aspectRatio) / 1.7; // Adjust divider for size
                doc.addImage(headerImgBase64, 'PNG', 0, 0, pdfWidth, pdfHeight);
            }

            if (footerImgBase64) {
                const imgProps = doc.getImageProperties(footerImgBase64);
                const aspectRatio = imgProps.height / imgProps.width;
                const pdfWidth = doc.internal.pageSize.getWidth();
                const pdfHeight = (pdfWidth * aspectRatio) / 3.5; 
                doc.addImage(footerImgBase64, 'PNG', 0, pageHeight - pdfHeight, pdfWidth, pdfHeight);
            }
        };
        
        addHeaderAndFooter(pdf);
        let yPos = headerImgBase64 ? (pageWidth / (pdf.getImageProperties(headerImgBase64).width / pdf.getImageProperties(headerImgBase64).height)) / 1.7 + 5 : margin;
        
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'bold');
        pdf.text("FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", pageWidth / 2, yPos, { align: 'center' });
        yPos += 5;

        // User Info Section (Two tables side-by-side)
        const tableContainerWidth = pageWidth - margin * 2;
        const leftTableWidth = tableContainerWidth * 0.25;
        const rightTableWidth = tableContainerWidth * 0.73;

        const cellStyles: UserOptions['styles'] = { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 };
        const headerStyle: UserOptions['styles'] = { ...cellStyles, fillColor: '#E5E7EB', fontStyle: 'bold' };
        
        (pdf as any).autoTable({
            body: [
                [{ content: 'FECHA', rowSpan: 2, styles: { ...headerStyle, valign: 'middle', fillColor: '#92D050' } }, { content: 'AÑO', styles: { ...headerStyle, fillColor: '#FFFF00' } }, { content: 'MES', styles: { ...headerStyle, fillColor: '#FFFF00' } }, { content: 'DIA', styles: { ...headerStyle, fillColor: '#FFFF00' } }],
                [format(acta.fechaMantenimiento || new Date(), 'yyyy'), format(acta.fechaMantenimiento || new Date(), 'MM'), format(acta.fechaMantenimiento || new Date(), 'dd')]
            ],
            startY: yPos,
            theme: 'grid',
            styles: { ...cellStyles, halign: 'center' },
            tableWidth: leftTableWidth,
            margin: { left: margin },
        });

        const fechaTableY = (pdf as any).lastAutoTable.finalY;

        (pdf as any).autoTable({
            body: [[{ content: 'Semestre', styles: headerStyle }, { content: acta.semestre || '', styles: { halign: 'center' } }]],
            startY: fechaTableY,
            theme: 'grid',
            styles: cellStyles,
            tableWidth: leftTableWidth,
            margin: { left: margin },
        });

        const userInfoTableY = (pdf as any).lastAutoTable.finalY;

        const userInfoTableBody = [
            [ { content: 'Nombre de Usuario:', styles: headerStyle }, { content: acta.nombreUsuario || '' }, { content: 'Cedula:', styles: headerStyle }, { content: acta.cedula || '' } ],
            [ { content: 'Cargo:', styles: headerStyle }, { content: acta.cargo || '' }, { content: 'Nivel:', styles: headerStyle }, { content: acta.nivel || '' } ],
            [ { content: 'Sede:', styles: headerStyle }, { content: acta.sede || '' }, { content: 'Piso:', styles: headerStyle }, { content: acta.piso || '' } ],
            [ { content: 'Teléfono:', styles: headerStyle }, { content: acta.tel || '', colSpan: 3 } ],
        ];
        
        (pdf as any).autoTable({
            body: userInfoTableBody,
            startY: yPos,
            theme: 'grid',
            styles: cellStyles,
            margin: { left: margin + leftTableWidth + 2 },
            tableWidth: rightTableWidth,
            columnStyles: { 0: { cellWidth: 35 }, 2: { cellWidth: 15 } },
        });
        
        yPos = Math.max(userInfoTableY, (pdf as any).lastAutoTable.finalY) + 2;
        
        // --- Equipment Table ---
        const equiposRegistrados = (acta.equipos || []).filter(e => e.tipo && (e.modelo || e.serial || e.placa));
        const equiposData = equiposRegistrados.map(equipo => [
            { content: equipo.tipo.replace('_', ' '), styles: { ...headerStyle } },
            `Modelo: ${equipo.modelo || ''}`,
            `Serial: ${equipo.serial || ''}`,
            `Placa: ${equipo.placa || ''}`
        ]);
        const componentesText = Object.entries(acta.componentes || {}).map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`).join('   ');
        const componentesData = [[
            { content: 'Componentes', styles: { ...headerStyle } },
            { content: componentesText, colSpan: 3 }
        ]];
        const novedadData = [[
            { content: 'NOVEDAD ENCONTRADA:', styles: { ...headerStyle, valign: 'top' } },
            { content: acta.novedadEncontrada || '', colSpan: 3, styles: { minCellHeight: 15 } }
        ]];
        (pdf as any).autoTable({
            startY: yPos,
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fillColor: '#1F2937', textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
            body: [...equiposData, ...componentesData, ...novedadData],
            theme: 'grid', styles: cellStyles, margin: { left: margin, right: margin },
            columnStyles: { 0: { cellWidth: 47 }, 1: { cellWidth: 'auto' }, 2: { cellWidth: 'auto' }, 3: { cellWidth: 'auto' } }
        });
        yPos = (pdf as any).lastAutoTable.finalY;
        
        const generateTaskTable = (title: string, tasks: string[], data: any) => {
            const body = tasks.map(task => [
                task,
                { content: data?.[sanitizeTaskKey(task)]?.aplica ? 'X' : '', styles: { halign: 'center', fontStyle: 'bold' } },
                { content: data?.[sanitizeTaskKey(task)]?.noAplica ? 'X' : '', styles: { halign: 'center', fontStyle: 'bold' } }
            ]);
            const tableHeight = (body.length + 2) * 6; // Rough height estimation
            if (yPos + tableHeight > pageHeight - 30) {
                if (footerImgBase64) {
                    const imgProps = pdf.getImageProperties(footerImgBase64);
                    const aspectRatio = imgProps.height / imgProps.width;
                    const pdfWidth = pdf.internal.pageSize.getWidth();
                    const pdfHeight = (pdfWidth * aspectRatio) / 3.5; 
                    pdf.addImage(footerImgBase64, 'PNG', 0, pageHeight - pdfHeight, pdfWidth, pdfHeight);
                }
                pdf.addPage();
                addHeaderAndFooter(pdf);
                yPos = headerImgBase64 ? (pageWidth / (pdf.getImageProperties(headerImgBase64).width / pdf.getImageProperties(headerImgBase64).height)) / 1.7 + 5 : margin;
            }

            (pdf as any).autoTable({
                startY: yPos + 2,
                head: [
                    [{ content: title, colSpan: 3, styles: { fillColor: '#1F2937', textColor: 255, fontStyle: 'bold', halign: 'center' } }],
                    [{ content: 'Descripción', styles: headerStyle }, 
                     { content: 'APLICA', styles: { ...headerStyle, halign: 'center' } }, 
                     { content: 'NO APLICA', styles: { ...headerStyle, halign: 'center' } }]
                ],
                body: body, theme: 'grid', styles: cellStyles, headStyles: { fontStyle: 'bold' },
                columnStyles: { 1: { cellWidth: 15 }, 2: { cellWidth: 20 } },
                margin: { left: margin, right: margin }
            });
            yPos = (pdf as any).lastAutoTable.finalY;
        };
        
        generateTaskTable("HARDWARE - SOFTWARE", hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
        generateTaskTable("CONECTIVIDAD - DATACENTER", conectividadTasksList, acta.conectividadTasks);
        generateTaskTable("CAPACITACION Y ORIENTACION", capacitacionTasksList, acta.capacitacionTasks);

        if (footerImgBase64) {
             const imgProps = pdf.getImageProperties(footerImgBase64);
            const aspectRatio = imgProps.height / imgProps.width;
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (pdfWidth * aspectRatio) / 3.5; 
            pdf.addImage(footerImgBase64, 'PNG', 0, pageHeight - pdfHeight, pdfWidth, pdfHeight);
        }
        
        // --- PAGE 2 ---
        pdf.addPage();
        addHeaderAndFooter(pdf);
        yPos = headerImgBase64 ? (pageWidth / (pdf.getImageProperties(headerImgBase64).width / pdf.getImageProperties(headerImgBase64).height)) / 1.7 + 5 : margin;

        generateTaskTable("EVIDENCIAS", evidenciasTasksList, acta.evidenciasTasks);
        
        (pdf as any).autoTable({
            startY: yPos + 2,
            head: [[{ content: 'OBSERVACIONES', styles: { fillColor: '#1F2937', textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 40, valign: 'top' } }]],
            theme: 'grid', styles: cellStyles, margin: { left: margin, right: margin }
        });
        yPos = (pdf as any).lastAutoTable.finalY + 10;
        
        const [firmaRecibiBase64, firmaEntregaBase64] = await Promise.all([
          fetchImageAsBase64(acta.firmaRecibiFirma || ''),
          fetchImageAsBase64(acta.firmaEntregaFirma || '')
        ]);
        
        (pdf as any).autoTable({
            startY: yPos,
            body: [
                [
                    { content: '', styles: { minCellHeight: 35, halign: 'center', valign: 'middle' } },
                    { content: '', styles: { minCellHeight: 35, halign: 'center', valign: 'middle' } }
                ],
                [
                    { content: acta.firmaRecibiNombre || '', styles: { halign: 'center', cellPadding: { top: 2 } } },
                    { content: acta.firmaEntregaNombre || '', styles: { halign: 'center', cellPadding: { top: 2 } } }
                ],
                [
                    { content: 'Recibí a conformidad', styles: { halign: 'center', fontStyle: 'bold' } },
                    { content: 'Entregué a conformidad', styles: { halign: 'center', fontStyle: 'bold' } }
                ]
            ],
            theme: 'grid',
            styles: { fontSize: 8, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin },
            didDrawCell: (data: any) => {
              if (data.row.index === 0 && data.cell.raw) {
                const imgBase64 = data.column.index === 0 ? firmaRecibiBase64 : firmaEntregaBase64;
                if (imgBase64) {
                  try {
                    const imgWidth = 50;
                    const imgHeight = 25;
                    const x = data.cell.x + (data.cell.width - imgWidth) / 2;
                    const y = data.cell.y + (data.cell.height - imgHeight) / 2;
                    pdf.addImage(imgBase64, 'PNG', x, y, imgWidth, imgHeight);
                  } catch (e) {
                      console.error("Error adding image to PDF:", e);
                  }
                }
              }
            }
        });
        yPos = (pdf as any).lastAutoTable.finalY;

        if (footerImgBase64) {
            const imgProps = pdf.getImageProperties(footerImgBase64);
            const aspectRatio = imgProps.height / imgProps.width;
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (pdfWidth * aspectRatio) / 3.5; 
            pdf.addImage(footerImgBase64, 'PNG', 0, pageHeight - pdfHeight, pdfWidth, pdfHeight);
        }
        
        const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
        pdf.save(`acta-${safeConsecutivo}.pdf`);

        toast({ title: "PDF Generado", description: "El archivo PDF se ha descargado." });

    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({ title: "Error", description: "No se pudo generar el PDF. " + (error instanceof Error ? error.message : ''), variant: "destructive" });
    }

    setIsDownloadingPdf(false);
  };

  return (
    <div className="acta-preview-container space-y-4">
        <div className="flex justify-end print-hide">
            <Button onClick={handleDownloadPdf} disabled={isDownloadingPdf}>
                {isDownloadingPdf ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...</>
                ) : (
                    <><Download className="mr-2 h-4 w-4" /> Descargar PDF</>
                )}
            </Button>
        </div>
      <div id="acta-preview-content">
        <MantenimientoPreview acta={acta} />
      </div>
    </div>
  );
}

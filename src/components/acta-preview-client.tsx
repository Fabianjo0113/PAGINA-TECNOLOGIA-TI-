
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
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        // Using a CORS proxy for external images to avoid canvas tainting
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image from ${url}. Status: ${response.status}`);
            return null; // Return null if fetching fails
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
        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
        const pageHeight = pdf.internal.pageSize.getHeight();
        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 10;
        let yPos = 0;

        const [headerImgBase64, footerImgBase64] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/hRmNq6qD/Imagen4.png"),
            fetchImageAsBase64("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png")
        ]);

        const addHeader = (doc: jsPDF) => {
            if (headerImgBase64) {
                const imgProps = doc.getImageProperties(headerImgBase64);
                const aspectRatio = imgProps.height / imgProps.width;
                const pdfWidth = doc.internal.pageSize.getWidth();
                const pdfHeight = pdfWidth * aspectRatio;
                doc.addImage(headerImgBase64, 'PNG', 0, 0, pdfWidth, pdfHeight);
                yPos = pdfHeight - 20; 
            } else {
                yPos = margin;
            }
        };

        const addFooter = (doc: jsPDF) => {
            if (footerImgBase64) {
                const imgProps = doc.getImageProperties(footerImgBase64);
                const aspectRatio = imgProps.height / imgProps.width;
                const pdfWidth = doc.internal.pageSize.getWidth();
                const pdfHeight = (pdfWidth * aspectRatio) / 2.5;
                doc.addImage(footerImgBase64, 'PNG', 0, pageHeight - pdfHeight, pdfWidth, pdfHeight);
            }
        };
        
        // --- PAGE 1 ---
        addHeader(pdf);
        pdf.setFontSize(8);
        pdf.setFont('helvetica', 'bold');
        pdf.text("FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", pageWidth / 2, yPos, { align: 'center' });
        yPos += 5;

        // --- Main Info Table (Two tables side-by-side) ---
        const tableContainerWidth = pageWidth - margin * 2;
        const leftTableWidth = tableContainerWidth * 0.25;
        const rightTableWidth = tableContainerWidth * 0.73;

        const fechaTableBody = [
            [{ content: 'AÑO', styles: { halign: 'center', fontStyle: 'normal', fillColor: '#FFFFFF', textColor: 0, lineWidth: 0.1 } }, 
             { content: 'MES', styles: { halign: 'center', fontStyle: 'normal', fillColor: '#FFFFFF', textColor: 0, lineWidth: 0.1 } }, 
             { content: 'DIA', styles: { halign: 'center', fontStyle: 'normal', fillColor: '#FFFFFF', textColor: 0, lineWidth: 0.1 } }],
            [
                acta.fechaMantenimiento ? format(acta.fechaMantenimiento, 'yyyy') : '',
                acta.fechaMantenimiento ? format(acta.fechaMantenimiento, 'MM') : '',
                acta.fechaMantenimiento ? format(acta.fechaMantenimiento, 'dd') : ''
            ]
        ];

        pdf.autoTable({
            head: [[
                { content: 'FECHA', rowSpan: 2, styles: { valign: 'middle', fontStyle: 'bold', halign: 'center' } },
                { content: '', colSpan: 3 }
            ]],
            body: fechaTableBody,
            startY: yPos,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            tableWidth: leftTableWidth,
            margin: { left: margin },
            headStyles: {
                0: { 1: { cellWidth: 'auto', colSpan: 3 } }, 
            }
        });
        let lastYFecha = pdf.lastAutoTable.finalY;
        
        pdf.autoTable({
            body: [[{ content: 'Semestre', styles: {fontStyle: 'bold'} }, { content: acta.semestre || '', styles: { halign: 'center' } }]],
            startY: lastYFecha,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 },
            tableWidth: leftTableWidth,
            margin: { left: margin },
        });

        const userInfoTableBody = [
            [ { content: 'Nombre de Usuario:', styles: { fontStyle: 'bold' } }, { content: acta.nombreUsuario || '' }, { content: 'Cedula:', styles: { fontStyle: 'bold' } }, { content: acta.cedula || '' } ],
            [ { content: 'Cargo:', styles: { fontStyle: 'bold' } }, { content: acta.cargo || '' }, { content: 'Nivel:', styles: { fontStyle: 'bold' } }, { content: acta.nivel || '' } ],
            [ { content: 'Sede:', styles: { fontStyle: 'bold' } }, { content: acta.sede || '' }, { content: 'Piso:', styles: { fontStyle: 'bold' } }, { content: acta.piso || '' } ],
            [ { content: 'Tel:', styles: { fontStyle: 'bold' }, colSpan: 3 }, { content: acta.tel || ''} ],
        ];
        
        pdf.autoTable({
            body: userInfoTableBody,
            startY: yPos,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin + leftTableWidth + 2 },
            tableWidth: rightTableWidth,
            columnStyles: {
                0: { cellWidth: 35 }, 
                2: { cellWidth: 15 },
            },
        });
        
        yPos = pdf.lastAutoTable.finalY > pdf.lastAutoTable.finalY ? pdf.lastAutoTable.finalY : pdf.lastAutoTable.finalY;
        yPos += 2;

        // --- Equipment Table ---
        const equipos = ['ESCRITORIO', 'MONITOR', 'IMPRESORA', 'ESCANER', 'TELEFONO', 'SWITCH', 'ATRIL_DIGITURNO', 'PANTALLA_DIGITURNO'];
        const equiposData = equipos.map(tipo => {
            const equipo = acta.equipos?.find(e => e.tipo === tipo) || { modelo: '', serial: '', placa: '' };
            return [
                { content: tipo.replace('_', ' '), styles: { fontStyle: 'bold', fillColor: '#F3F4F6' } },
                `Modelo: ${equipo.modelo || ''}`, 
                `Serial: ${equipo.serial || ''}`, 
                `Placa: ${equipo.placa || ''}`
            ];
        });

        const componentesText = Object.entries(acta.componentes || {}).map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`).join('   ');
        const componentesData = [[
            { content: 'Componentes', styles: { fontStyle: 'bold', fillColor: '#F3F4F6' } },
            { content: componentesText, colSpan: 3 }
        ]];
        
        const novedadData = [[
            { content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: '#F3F4F6', valign: 'top' } },
            { content: acta.novedadEncontrada || '', colSpan: 3, styles: { minCellHeight: 15 } }
        ]];

        pdf.autoTable({
            startY: yPos,
            head: [[{ content: 'Datos del Equipo y dispositivos', styles: { fillColor: '#1F2937', textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
            body: [...equiposData, ...componentesData, ...novedadData],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin },
            columnStyles: {
                0: { cellWidth: 35 },
                1: { cellWidth: 50 },
                2: { cellWidth: 60 },
                3: { cellWidth: 'auto' },
            }
        });
        yPos = pdf.lastAutoTable.finalY;

        const generateTaskTable = (title: string, tasks: string[], data: any) => {
            const body = tasks.map(task => [
                task,
                { content: data?.[sanitizeTaskKey(task)]?.aplica ? 'X' : '', styles: { halign: 'center', fontStyle: 'bold' } },
                { content: data?.[sanitizeTaskKey(task)]?.noAplica ? 'X' : '', styles: { halign: 'center', fontStyle: 'bold' } }
            ]);

            const tableHeight = (body.length + 2) * 6; // Rough height estimation
            if (yPos + tableHeight > pageHeight - 30) {
                addFooter(pdf);
                pdf.addPage();
                yPos = 0; // Reset yPos for new page
                addHeader(pdf);
            }

            pdf.autoTable({
                startY: yPos + 2,
                head: [
                    [{ content: title, colSpan: 3, styles: { fillColor: '#1F2937', textColor: 255, fontStyle: 'bold', halign: 'center' } }],
                    [{ content: 'Descripción', styles: { fillColor: '#E5E7EB' } }, 
                     { content: 'APLICA', styles: { halign: 'center', fillColor: '#E5E7EB' } }, 
                     { content: 'NO APLICA', styles: { halign: 'center', fillColor: '#E5E7EB' } }]
                ],
                body: body, theme: 'grid', styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 }, headStyles: { fontStyle: 'bold' },
                columnStyles: { 1: { cellWidth: 15, halign: 'center' }, 2: { cellWidth: 20, halign: 'center' } },
                margin: { left: margin, right: margin }
            });
            yPos = pdf.lastAutoTable.finalY;
        };
        
        generateTaskTable("HARDWARE - SOFTWARE", hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
        generateTaskTable("CONECTIVIDAD - DATACENTER", conectividadTasksList, acta.conectividadTasks);
        generateTaskTable("CAPACITACION Y ORIENTACION", capacitacionTasksList, acta.capacitacionTasks);

        addFooter(pdf);
        
        // --- PAGE 2 ---
        pdf.addPage();
        yPos = 0;
        addHeader(pdf);

        generateTaskTable("EVIDENCIAS", evidenciasTasksList, acta.evidenciasTasks);
        
        pdf.autoTable({
            startY: yPos + 2,
            head: [[{ content: 'OBSERVACIONES', styles: { fillColor: '#1F2937', textColor: 255, fontStyle: 'bold', halign: 'center' } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 40 } }]],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }
        });
        yPos = pdf.lastAutoTable.finalY + 10;
        
        const [firmaRecibiBase64, firmaEntregaBase64] = await Promise.all([
          fetchImageAsBase64(acta.firmaRecibiFirma || ''),
          fetchImageAsBase64(acta.firmaEntregaFirma || '')
        ]);
        
        const firmaHeight = 30;
        if (firmaRecibiBase64) pdf.addImage(firmaRecibiBase64, 'PNG', margin + 15, yPos, 60, firmaHeight);
        if (firmaEntregaBase64) pdf.addImage(firmaEntregaBase64, 'PNG', pageWidth/2 + 15, yPos, 60, firmaHeight);

        yPos += firmaHeight + 2;
        pdf.setLineWidth(0.2);
        pdf.line(margin + 5, yPos, margin + 85, yPos);
        pdf.line(pageWidth/2 + 5, yPos, pageWidth/2 + 85, yPos);
        
        yPos += 5;
        pdf.setFontSize(8);
        pdf.text(acta.firmaRecibiNombre || '', margin + 45, yPos, { align: 'center' });
        pdf.text(acta.firmaEntregaNombre || '', pageWidth/2 + 45, yPos, { align: 'center' });
        yPos += 4;
        pdf.setFont('helvetica', 'bold');
        pdf.text('Recibí a conformidad', margin + 45, yPos, { align: 'center' });
        pdf.text('Entregué a conformidad', pageWidth/2 + 45, yPos, { align: 'center' });

        addFooter(pdf);
        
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

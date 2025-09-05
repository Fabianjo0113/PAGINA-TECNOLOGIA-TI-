
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey, ComponentesEnum } from '@/lib/schema';
import Image from 'next/image';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

async function fetchImageAsBase64(url: string): Promise<string | null> {
    if (!url) return null;
    try {
        // Data URLs are already base64, just return them
        if (url.startsWith('data:image')) {
            return url;
        }

        // For external URLs, use a CORS proxy to avoid tainted canvas issues in some environments
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        
        if (!response.ok) {
            console.error(`Failed to fetch image from ${url} via proxy: ${response.status} ${response.statusText}`);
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
}


export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
        const [
            headerImageBase64,
            firmaRecibiBase64,
            firmaEntregaBase64,
            pieDePaginaBase64
        ] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
            fetchImageAsBase64(acta.firmaRecibiFirma || ''),
            fetchImageAsBase64(acta.firmaEntregaFirma || ''),
            fetchImageAsBase64("https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png"),
        ]);

        if (!headerImageBase64) throw new Error("No se pudo cargar la imagen del encabezado.");

        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'letter'
        });

        const margin = 15;
        const footerHeight = 20;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        let headerHeight = 0; 
        
        const addHeader = (doc: jsPDF) => {
            const headerImgProps = pdf.getImageProperties(headerImageBase64);
            const headerAspectRatio = headerImgProps.height / headerImgProps.width;
            const headerPdfHeight = (pageWidth - margin * 2) * headerAspectRatio;
            
            doc.addImage(headerImageBase64, 'PNG', margin, margin, pageWidth - margin * 2, headerPdfHeight);
            
            doc.setFontSize(8).setFont("helvetica", "bold");
            doc.text("FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", pageWidth / 2, margin + headerPdfHeight + 2, { align: 'center' });
            
            headerHeight = margin + headerPdfHeight + 5; 
            return headerHeight;
        };
        
        const addFooter = (doc: jsPDF) => {
             if (pieDePaginaBase64) {
                const footerImgProps = pdf.getImageProperties(pieDePaginaBase64);
                const footerAspectRatio = footerImgProps.height / footerImgProps.width;
                const footerPdfHeight = (pageWidth - margin * 2) * footerAspectRatio;
                doc.addImage(pieDePaginaBase64, 'PNG', margin, pageHeight - margin - footerPdfHeight, pageWidth - margin * 2, footerPdfHeight);
            }
        };
        
        const checkAndAddPage = (currentY: number, requiredHeight: number): number => {
            if (currentY + requiredHeight > pageHeight - margin - footerHeight) {
                pdf.addPage();
                addHeader(pdf);
                return headerHeight;
            }
            return currentY;
        };
        
        let currentPage = 1;
        let y = addHeader(pdf);
        
        pdf.setFontSize(10).setFont("helvetica", "bold");
        pdf.text(acta.consecutivo || 'ACTA-XXXX', pageWidth - margin, y - 8, { align: 'right' });
        
        const date = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();
        
        // --- Main Info ---
         const dateTable = {
            body: [
                [{ content: 'FECHA', colSpan: 3, styles: { halign: 'center', fontStyle: 'bold', fillColor: [220, 220, 220] } }],
                [{ content: 'AÑO' }, { content: 'MES' }, { content: 'DÍA' }],
                [format(date, 'yyyy'), format(date, 'MM'), format(date, 'dd')],
                [{ content: 'Semestre', styles: { fontStyle: 'bold' } }, { content: acta.semestre || '', colSpan: 2 }]
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
        };

        const userInfoTable = {
            body: [
                [{ content: 'Nombre de Usuario:', styles: { fontStyle: 'bold' } }, { content: acta.nombreUsuario || '' }, { content: 'Cédula:', styles: { fontStyle: 'bold' } }, { content: acta.cedula || '' }],
                [{ content: 'Cargo:', styles: { fontStyle: 'bold' } }, { content: acta.cargo || '' }, { content: 'Nivel:', styles: { fontStyle: 'bold' } }, { content: acta.nivel || '' }],
                [{ content: 'Sede:', styles: { fontStyle: 'bold' } }, { content: acta.sede || '' }, { content: 'Piso:', styles: { fontStyle: 'bold' } }, { content: acta.piso || '' }, { content: 'Tel:', styles: { fontStyle: 'bold' } }, { content: acta.tel || '' }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            columnStyles: { 0: { cellWidth: 30 }, 2: { cellWidth: 15 }, 4: { cellWidth: 8 } }
        };

        (pdf as any).autoTable({
            startY: y,
            body: [[{ content: dateTable, styles: { cellPadding: 0 } }, { content: userInfoTable, styles: { cellPadding: 0 } }]],
            theme: 'plain',
            styles: { lineWidth: 0 },
            margin: { left: margin, right: margin },
            columnStyles: { 0: { cellWidth: (pageWidth - margin * 2) * 0.4 }, 1: { cellWidth: (pageWidth - margin * 2) * 0.6 } }
        });
        y = (pdf as any).lastAutoTable.finalY + 3;

        // --- Equipos ---
        const equiposBody = Array.isArray(acta.equipos) && acta.equipos.length > 0
            ? acta.equipos.map(eq => [
                { content: `${eq.tipo || ''}:`, styles: { fontStyle: 'bold' } },
                `Modelo: ${eq.modelo || ''}`,
                `Serial: ${eq.serial || ''}`,
                `Placa: ${eq.placa || ''}`
            ]) : [[{ content: 'No se han agregado equipos.', colSpan: 4, styles: { halign: 'center' } }]];

        (pdf as any).autoTable({
            startY: y,
            head: [[{ content: "Datos del Equipo y dispositivos", colSpan: 4, styles: { halign: 'center', fontStyle: 'bold', fillColor: [220, 220, 220] } }]],
            body: equiposBody,
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin },
            didDrawPage: (data: any) => { if (data.pageNumber >= currentPage) { addHeader(pdf); data.cursor.y = headerHeight; currentPage++; } }
        });
        y = (pdf as any).lastAutoTable.finalY + 3;
        
        // --- Componentes ---
        const checkMark = "X";
        const componentCells = ComponentesEnum.map(comp => ({ content: `${acta.componentes?.[comp] ? `[${checkMark}]` : '[  ]'} ${comp}`, styles: { halign: 'left', cellPadding: 0.5 } }));
        
        (pdf as any).autoTable({
            startY: y,
            head: [[{ content: "Componentes", colSpan: ComponentesEnum.length, styles: { halign: 'center', fontStyle: 'bold', fillColor: [220, 220, 220] } }]],
            body: [ componentCells, [{ content: `NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || ''}`, colSpan: ComponentesEnum.length, styles: { fontStyle: 'bold', cellPadding: 1.5 } }] ],
            theme: 'grid', styles: { fontSize: 7, lineWidth: 0.1, lineColor: [0, 0, 0] }, margin: { left: margin, right: margin },
            didDrawPage: (data: any) => { if (data.pageNumber >= currentPage) { addHeader(pdf); data.cursor.y = headerHeight; currentPage++; } }
        });
        y = (pdf as any).lastAutoTable.finalY + 3;

        // --- Task Tables ---
        const drawTaskTable = (startY: number, title: string, tasks: string[], taskData: any) => {
            const finalY = (pdf as any).lastAutoTable.finalY || startY;
            (pdf as any).autoTable({
                startY: finalY,
                head: [
                    [{ content: title, colSpan: 3, styles: { halign: 'center', fontStyle: 'bold', fillColor: [220, 220, 220] } }],
                    [{ content: "Descripción", styles: { fontStyle: 'bold' } }, { content: "Aplica", styles: { fontStyle: 'bold', halign: 'center' } }, { content: "No Aplica", styles: { fontStyle: 'bold', halign: 'center' } }]
                ],
                body: tasks.map(task => { const taskKey = sanitizeTaskKey(task); const data = taskData[taskKey] || { aplica: false, noAplica: false }; return [task, data.aplica ? 'X' : '', data.noAplica ? 'X' : '']; }),
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0,0,0] },
                columnStyles: { 0: { cellWidth: (pageWidth - margin*2) * 0.7 }, 1: { cellWidth: (pageWidth - margin*2) * 0.15, halign: 'center' }, 2: { cellWidth: (pageWidth - margin*2) * 0.15, halign: 'center' } },
                margin: { left: margin, right: margin },
                didDrawPage: (data: any) => { if (data.pageNumber >= currentPage) { addHeader(pdf); data.cursor.y = headerHeight; currentPage++; } }
            });
            return (pdf as any).lastAutoTable.finalY;
        };

        y = drawTaskTable(y, "HARDWARE - SOFTWARE", hardwareSoftwareTasksList, acta.hardwareSoftwareTasks || {});
        y = drawTaskTable(y, "CONECTIVIDAD - DATACENTER", conectividadTasksList, acta.conectividadTasks || {});
        y = drawTaskTable(y, "CAPACITACION Y ORIENTACION", capacitacionTasksList, acta.capacitacionTasks || {});
        y = drawTaskTable(y, "EVIDENCIAS", evidenciasTasksList, acta.evidenciasTasks || {});
        
        y = checkAndAddPage(y, 80);
        
        // --- Observaciones y Firmas ---
        (pdf as any).autoTable({ startY: y, head: [[{ content: 'OBSERVACIONES', styles: { fontStyle: 'bold', fillColor: [220,220,220] }}]], body: [[{ content: acta.observaciones || 'N/A', styles: { minCellHeight: 20 } }]], theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }, didDrawPage: (data: any) => { if (data.pageNumber >= currentPage) { addHeader(pdf); data.cursor.y = headerHeight; currentPage++; } } });
        y = (pdf as any).lastAutoTable.finalY + 5;
        
        const signatureBody = [
          [
              { content: firmaRecibiBase64 ? { image: firmaRecibiBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } }, 
              { content: firmaEntregaBase64 ? { image: firmaEntregaBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center' } }
          ],
          [
              { content: `Recibí a conformidad:\n${acta.firmaRecibiNombre || ''}`, styles: { halign: 'center' } },
              { content: `Entrega a conformidad:\n${acta.firmaEntregaNombre || ''}`, styles: { halign: 'center' } }
          ]
        ];
        
        (pdf as any).autoTable({ startY: y, body: signatureBody, theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, valign: 'middle' }, margin: { left: margin, right: margin }, didDrawPage: (data: any) => { if (data.pageNumber >= currentPage) { addHeader(pdf); data.cursor.y = headerHeight; currentPage++; } } });

        const totalPages = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) { pdf.setPage(i); addFooter(pdf); }

        const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
        pdf.save(`acta-${safeConsecutivo}.pdf`);
        toast({ title: "PDF Generado", description: "El archivo PDF se ha descargado." });

    } catch (error) {
        console.error("Error generating PDF:", error);
        toast({ title: "Error", description: "No se pudo generar el PDF. " + (error instanceof Error ? error.message : ''), variant: "destructive" });
    } finally {
        setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="acta-preview-container">
      <div className="container mx-auto py-6 px-4 print-hide">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
          <Button variant="outline" asChild>
            <Link href="/actas">
              <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado
            </Link>
          </Button>
          <div className="flex flex-wrap gap-2 justify-center">
            {acta.encuestaCompletada ? (
                <Button variant="outline" disabled>
                    <FileText className="mr-2 h-4 w-4" /> Encuesta Completada
                </Button>
            ) : (
                <Button asChild>
                    <Link href={`/encuesta/mantenimiento/${acta.id}`}>
                        <FileText className="mr-2 h-4 w-4" /> Llenar Encuesta de Satisfacción
                    </Link>
                </Button>
            )}
            <Button onClick={handleDownloadPdf} disabled={isDownloadingPdf}>
              {isDownloadingPdf ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando PDF...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" /> Descargar PDF
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
      <ActaForm initialData={acta} readOnly={true} />
    </div>
  );
}

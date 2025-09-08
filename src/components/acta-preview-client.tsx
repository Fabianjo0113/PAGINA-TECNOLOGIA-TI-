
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
import type { UserOptions } from 'jspdf-autotable';
import { format } from 'date-fns';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';

// Extend jsPDF with the autoTable plugin
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
}

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }

        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        
        const response = await fetch(proxyUrl);

        if (!response.ok) {
            console.error(`Failed to fetch image from ${url} via proxy: ${response.status} ${response.statusText}`);
            const directResponse = await fetch(url);
            if (!directResponse.ok) {
                console.error(`Direct fetch for image ${url} also failed: ${directResponse.status} ${directResponse.statusText}`);
                return null;
            }
             const blob = await directResponse.blob();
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
                 if (typeof reader.result === 'string') resolve(reader.result);
                 else reject(new Error("Failed to read file as Base64."));
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });

    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
};


export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'letter'
        }) as jsPDFWithAutoTable;

        const margin = 10;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        
        const [headerImgBase64, footerImgBase64, firmaRecibiImg, firmaEntregaImg] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
            fetchImageAsBase64("https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png"),
            fetchImageAsBase64(acta.firmaRecibiFirma || ''),
            fetchImageAsBase64(acta.firmaEntregaFirma || '')
        ]);
        
        const addPageContent = (didDrawPage: any) => {
            if (headerImgBase64) {
                const headerImgProps = pdf.getImageProperties(headerImgBase64);
                const headerAspectRatio = headerImgProps.height / headerImgProps.width;
                const headerPdfWidth = pageWidth - margin * 2;
                const headerPdfHeight = headerPdfWidth * headerAspectRatio;
                pdf.addImage(headerImgBase64, 'PNG', margin, 5, headerPdfWidth, headerPdfHeight);
            }
            pdf.setFontSize(8);
            pdf.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2', pageWidth / 2, 31, { align: 'center' });
            
            if (footerImgBase64) {
                const footerImgProps = pdf.getImageProperties(footerImgBase64);
                const footerAspectRatio = footerImgProps.height / footerImgProps.width;
                const footerPdfWidth = pageWidth - margin * 2;
                const footerPdfHeight = footerPdfWidth * footerAspectRatio;
                const footerY = pageHeight - footerPdfHeight - 5;
                pdf.addImage(footerImgBase64, 'PNG', margin, footerY, footerPdfWidth, footerPdfHeight);
            }
        };
        
        addPageContent({ pageNumber: 1 });
        let y = 35; 
        const tableStyles = { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0 };
        const headStyles = { fontStyle: 'bold' as const, fillColor: [230, 230, 230], textColor: 0, cellPadding: 1, fontSize: 7 };
        
        const fechaMantenimiento = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();

        // Main Header Table - Rebuilt to match the image
        const leftColWidth = (pageWidth - margin * 2) * 0.4;
        const rightColWidth = (pageWidth - margin * 2) * 0.6;
        
        const mainHeaderBody = [
          [
            // Left Column
            {
              content: [
                [
                  { content: 'FECHA', rowSpan: 2, styles: { ...headStyles, halign: 'center', valign: 'middle' } },
                  { content: 'AÑO', styles: { ...headStyles, halign: 'center' } },
                  { content: 'MES', styles: { ...headStyles, halign: 'center' } },
                  { content: 'DIA', styles: { ...headStyles, halign: 'center' } }
                ],
                [
                  { content: format(fechaMantenimiento, 'yyyy'), styles: { halign: 'center' } },
                  { content: format(fechaMantenimiento, 'MM'), styles: { halign: 'center' } },
                  { content: format(fechaMantenimiento, 'dd'), styles: { halign: 'center' } }
                ],
                [
                  { content: 'Semestre', styles: headStyles },
                  { content: acta.semestre || '', colSpan: 3 }
                ]
              ],
              styles: { cellWidth: leftColWidth, cellPadding: 0, tableWidth: 'auto' }
            },
            // Right Column
            {
              content: [
                [
                  { content: 'Nombre de Usuario:', styles: { ...headStyles, cellWidth: 'wrap' } },
                  { content: acta.nombreUsuario || '', colSpan: 2 },
                  { content: 'Cédula:', styles: { ...headStyles, cellWidth: 'wrap' } },
                  { content: acta.cedula || '' }
                ],
                [
                  { content: 'Cargo:', styles: headStyles },
                  { content: acta.cargo || '', colSpan: 2 },
                  { content: 'Nivel:', styles: { ...headStyles, cellWidth: 'wrap' } },
                  { content: acta.nivel || '' }
                ],
                [
                  { content: 'Sede:', styles: headStyles },
                  { content: acta.sede || '' },
                  { content: 'Piso:', styles: { ...headStyles, cellWidth: 'wrap' } },
                  { content: acta.piso || '' },
                  { content: 'Tel:', styles: { ...headStyles, cellWidth: 'wrap' } },
                  { content: acta.tel || '' }
                ]
              ],
              styles: { cellWidth: rightColWidth, cellPadding: 0, tableWidth: 'auto' }
            }
          ]
        ];

        pdf.autoTable({
          startY: y,
          body: mainHeaderBody,
          theme: 'plain',
          styles: { ...tableStyles, cellPadding: 0, lineWidth: 0 },
          tableWidth: 'wrap',
          didParseCell: (data) => {
            // This hook allows applying styles to nested tables
            if (typeof data.cell.content === 'object' && data.cell.content !== null && 'body' in data.cell.content) {
              (pdf as any).autoTable({ ...data.cell.content, theme: 'grid', startY: data.cell.y, margin: { left: data.cell.x + data.cell.padding('left') } });
              return false; // Prevent jspdf-autotable from drawing the cell content
            }
          },
          didDrawPage: (data) => { if(data.pageNumber > 1) addPageContent(data) }
        });
        
        y = pdf.autoTable.previous.finalY + 3;
        
        // --- Equipos, Componentes, Novedad Section ---
        const equiposBody = (acta.equipos || []).map(eq => [
            { content: eq.tipo.replace(/_/g, ' ') + ':', styles: { fontStyle: 'bold' } }, 
            { content: `Modelo: ${eq.modelo || ''}` },
            { content: `Serial: ${eq.serial || ''}` },
            { content: `Placa: ${eq.placa || ''}` }
        ]);

        const componentesBody = [ComponentesEnum.map(comp => `${comp}: ${acta.componentes?.[sanitizeTaskKey(comp)] ? 'X' : '_'}`).join('   ')];
        const novedadBody = [`NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || 'NINGUNA'}`];

        pdf.autoTable({
            startY: y,
            theme: 'grid',
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { ...headStyles, halign: 'center' } }]],
            body: equiposBody,
            foot: [
                [{ content: { body: [componentesBody], styles: { cellPadding: 1 } }, colSpan: 4, styles: { fontStyle: 'bold', halign: 'center', cellPadding: 0 }}],
                [{ content: { body: [novedadBody], styles: { cellPadding: 1, minCellHeight: 10 } }, colSpan: 4, styles: { cellPadding: 0 } }]
            ],
            styles: { ...tableStyles, fontSize: 7, cellPadding: 1 },
            columnStyles: { 0: {cellWidth: 30} },
            didDrawPage: (data) => { if(data.pageNumber > 1) addPageContent(data) }
        });
        y = pdf.autoTable.previous.finalY + 3;


        const createTaskTable = (title: string, tasks: string[], data: any, startY: number) => {
            const body = tasks.map(task => {
                const key = sanitizeTaskKey(task);
                return [task, data[key]?.aplica ? 'X' : '', data[key]?.noAplica ? 'X' : ''];
            });
            
            pdf.autoTable({
                startY: startY,
                head: [
                    [{ content: title, colSpan: 3, styles: { ...headStyles, halign: 'center' } }],
                    [{ content: 'Descripción', styles: headStyles }, { content: 'APLICA', styles: headStyles }, { content: 'NO APLICA', styles: headStyles }]
                ],
                body: body, theme: 'grid', styles: { ...tableStyles, fontSize: 7, cellPadding: 1 }, headStyles: { ...headStyles, fontSize: 7 },
                columnStyles: { 0: { cellWidth: 'auto' }, 1: { halign: 'center', cellWidth: 15 }, 2: { halign: 'center', cellWidth: 20 } },
                margin: { left: margin, right: margin },
                didDrawPage: (data) => { if(data.pageNumber > 1) addPageContent(data) }
            });
            return pdf.autoTable.previous.finalY + 3;
        };

        y = createTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y);
        y = createTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y);
        y = createTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y);
        y = createTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y);

        pdf.autoTable({
            startY: y,
            head: [[{ content: 'OBSERVACIONES', styles: {...headStyles, halign: 'left'} }]],
            body: [[{ content: acta.observaciones || 'Sin observaciones.', styles: { minCellHeight: 20, valign: 'top', fontSize: 7 } }]],
            theme: 'grid', styles: { ...tableStyles }, margin: {left: margin, right: margin },
            didDrawPage: (data) => { if(data.pageNumber > 1) addPageContent(data) }
        });
        y = pdf.autoTable.previous.finalY + 3;
        
        pdf.autoTable({
            startY: y,
            body: [
                [
                    { content: 'Recibí a conformidad:', styles: { fontStyle: 'bold', valign: 'bottom' } },
                    { content: 'Entrega a conformidad:', styles: { fontStyle: 'bold', valign: 'bottom' } },
                ],
                [
                    { content: firmaRecibiImg ? { image: firmaRecibiImg, width: 40, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center', valign: 'middle' } },
                    { content: firmaEntregaImg ? { image: firmaEntregaImg, width: 40, height: 20 } : '', styles: { minCellHeight: 25, halign: 'center', valign: 'middle' } },
                ],
                [
                    { content: `\n${acta.firmaRecibiNombre || ''}\nC.C:`, styles: { halign: 'center', minCellHeight: 15, valign: 'bottom' } },
                    { content: `\n${acta.firmaEntregaNombre || ''}\nC.C:`, styles: { halign: 'center', minCellHeight: 15, valign: 'bottom' } },
                ]
            ],
            theme: 'grid', styles: { ...tableStyles, fontSize: 8 }, margin: {left: margin, right: margin},
             didDrawPage: (data) => { if(data.pageNumber > 1) addPageContent(data) }
        });
        
        const pageCount = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            pdf.setPage(i);
            addPageContent({ pageNumber: i });
        }
        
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

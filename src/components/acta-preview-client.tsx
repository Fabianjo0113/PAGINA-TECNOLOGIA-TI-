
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
    if (!url || !url.startsWith('data:image')) {
        // Return null if the URL is empty or doesn't seem to be a data URL.
        // This prevents unnecessary fetch attempts for empty signatures.
        return null;
    }
    // It's already a data URL, so we can return it directly.
    return url;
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
        
        const headerHeight = headerImgBase64 ? 23 : 0;
        const footerHeight = footerImgBase64 ? 15 : 0;
        
        const addPageContent = (didDrawPage: any) => {
            if (headerImgBase64) {
                pdf.addImage(headerImgBase64, 'PNG', margin, 5, pageWidth - margin * 2, headerHeight);
            }
            pdf.setFontSize(8);
            pdf.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2', pageWidth / 2, 31, { align: 'center' });
            
            if (footerImgBase64) {
                const footerY = pageHeight - footerHeight - 5;
                pdf.addImage(footerImgBase64, 'PNG', margin, footerY, pageWidth - margin * 2, footerHeight);
            }
        };
        
        // --- Header Drawing ---
        addPageContent({} as any);

        let y = 35; 

        const fechaMantenimiento = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();

        const tableStyles = { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 100 };
        const headStyles = { fontStyle: 'bold' as const, fillColor: [230, 230, 230], textColor: 0 };
        
        // --- User Info Table ---
        const leftColWidth = 65;
        const rightColWidth = pageWidth - leftColWidth - (margin * 2) - 1; // 1mm for spacing
        
        const infoTableBody = [
          [
            {
              content: `
                FECHA
                AÑO: ${format(fechaMantenimiento, 'yyyy')}
                MES: ${format(fechaMantenimiento, 'MM')}
                DIA: ${format(fechaMantenimiento, 'dd')}
                Semestre: ${acta.semestre || ''}
              `,
              styles: { cellWidth: leftColWidth, valign: 'top', fontStyle: 'bold', minCellHeight: 28 },
              didParse: (data: any) => {
                const nestedTableY = data.cell.y + 2;
                (pdf as any).autoTable({
                    startY: nestedTableY,
                    body: [
                        [ { content: 'FECHA', rowSpan: 2, styles: { ...headStyles, halign: 'center', valign: 'middle' } }, { content: 'AÑO', styles: headStyles }, { content: 'MES', styles: headStyles }, { content: 'DIA', styles: headStyles } ],
                        [ { content: format(fechaMantenimiento, 'yyyy') }, { content: format(fechaMantenimiento, 'MM') }, { content: format(fechaMantenimiento, 'dd') } ],
                        [ { content: 'Semestre', styles: headStyles }, { content: acta.semestre || '', colSpan: 3 } ],
                    ],
                    theme: 'grid', styles: { ...tableStyles, halign: 'center' },
                    margin: { left: data.cell.x + 1 }, tableWidth: data.cell.width - 2
                });
              }
            },
            {
              content: '', // Empty content, we'll draw the table in didParse
              styles: { cellWidth: rightColWidth, valign: 'top' },
              didParse: (data: any) => {
                 const nestedTableY = data.cell.y + 2;
                 (pdf as any).autoTable({
                    startY: nestedTableY,
                    body: [
                      [{ content: 'Nombre de Usuario:', styles: { ...headStyles, cellWidth: 35 } }, { content: acta.nombreUsuario || '' }, { content: 'Cédula:', styles: { ...headStyles, cellWidth: 15 } }, { content: acta.cedula || '' }],
                      [{ content: 'Cargo:', styles: headStyles }, { content: acta.cargo || '' }, { content: 'Nivel:', styles: headStyles }, { content: acta.nivel || '' }],
                      [{ content: 'Sede:', styles: headStyles }, { content: acta.sede || '' }, { content: 'Piso:', styles: { ...headStyles, cellWidth: 15 } }, { content: acta.piso || '' }],
                      [{ content: 'Teléfono:', styles: headStyles }, { content: acta.tel || '', colSpan: 3 }],
                    ],
                    theme: 'grid', styles: tableStyles,
                    margin: { left: data.cell.x + 1 }, tableWidth: data.cell.width - 2
                });
              }
            }
          ]
        ];

        // Draw the main container table (without its own borders)
        pdf.autoTable({
            startY: y,
            theme: 'plain',
            styles: { lineWidth: 0 },
            body: infoTableBody,
        });

        y = pdf.autoTable.previous.finalY + 3;

        // --- Equipment & Components Table ---
        const equiposBody = acta.equipos?.map(eq => [
            { content: eq.tipo.replace(/_/g, ' ') + ':', styles: { fontStyle: 'bold' } }, 
            { content: `Modelo: ${eq.modelo || ''}` },
            { content: `Serial: ${eq.serial || ''}` },
            { content: `Placa: ${eq.placa || ''}` }
        ]) || [];
        
        pdf.autoTable({
            startY: y,
            theme: 'grid',
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { ...headStyles, halign: 'center' } }]],
            body: equiposBody,
            styles: tableStyles,
            headStyles: headStyles,
            didDrawPage: addPageContent,
        });
        y = pdf.autoTable.previous.finalY;

        const componentesBody = [
          ComponentesEnum.map(comp => ({ content: `${comp}: ${acta.componentes?.[comp] ? 'X' : ''}`, styles: { halign: 'center' }})),
          [{ content: `NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || 'NINGUNA'}`, colSpan: ComponentesEnum.length, styles: { cellPadding: 1, minCellHeight: 10 } }]
        ];

        pdf.autoTable({
            startY: y,
            theme: 'grid',
            head: [[{ content: 'Componentes', colSpan: ComponentesEnum.length, styles: { ...headStyles, halign: 'center' } }]],
            body: componentesBody,
            styles: { ...tableStyles },
            didDrawPage: addPageContent
        });
        y = pdf.autoTable.previous.finalY + 5;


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
                body: body,
                theme: 'grid', 
                styles: tableStyles, 
                headStyles: headStyles,
                columnStyles: { 
                    0: { cellWidth: 'auto' },
                    1: { halign: 'center', cellWidth: 15 },
                    2: { halign: 'center', cellWidth: 20 } 
                },
                margin: { left: margin, right: margin },
                didDrawPage: addPageContent
            });
            return pdf.autoTable.previous.finalY + 5;
        };

        y = createTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y);
        y = createTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y);
        y = createTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y);
        y = createTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y);

        pdf.autoTable({
            startY: y,
            head: [[{ content: 'OBSERVACIONES', styles: { ...headStyles } }]],
            body: [[{ content: acta.observaciones || 'Sin observaciones.', styles: { minCellHeight: 20, valign: 'top' } }]],
            theme: 'grid', styles: tableStyles, margin: {left: margin, right: margin }, didDrawPage: addPageContent
        });
        y = pdf.autoTable.previous.finalY + 5;
        
        pdf.autoTable({
            startY: y,
            body: [
                [
                    { content: 'Recibí a conformidad:', styles: { fontStyle: 'bold' } },
                    { content: 'Entrega a conformidad:', styles: { fontStyle: 'bold' } },
                ],
                [
                    { content: firmaRecibiImg ? { image: firmaRecibiImg, width: 50, height: 25 } : '', styles: { minCellHeight: 30, halign: 'center', valign: 'bottom' } },
                    { content: firmaEntregaImg ? { image: firmaEntregaImg, width: 50, height: 25 } : '', styles: { minCellHeight: 30, halign: 'center', valign: 'bottom' } },
                ],
                [
                    { content: `\n\n${acta.firmaRecibiNombre || ''}\nC.C:`, styles: { halign: 'center', minCellHeight: 15, valign: 'bottom' } },
                    { content: `\n\n${acta.firmaEntregaNombre || ''}\nC.C:`, styles: { halign: 'center', minCellHeight: 15, valign: 'bottom' } },
                ]
            ],
            theme: 'grid', styles: tableStyles, margin: {left: margin, right: margin},
            didDrawPage: addPageContent
        });
        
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

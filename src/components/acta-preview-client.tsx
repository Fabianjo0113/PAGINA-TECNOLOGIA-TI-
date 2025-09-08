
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
        return null;
    }
    try {
        // No need to fetch if it's already a data URL
        return url;
    } catch (error) {
        console.error("Error processing image data URL:", error);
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
        
        const headerHeight = headerImgBase64 ? 23 : 0;
        const footerHeight = footerImgBase64 ? 15 : 0;
        
        const addPageContent = (didDrawPage: any) => {
            pdf.setFontSize(8);
            if (headerImgBase64) {
                pdf.addImage(headerImgBase64, 'PNG', margin, 5, pageWidth - margin * 2, headerHeight);
            }
            pdf.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2', pageWidth / 2, 31, { align: 'center' });
            
            if (footerImgBase64) {
                const footerY = pageHeight - footerHeight - 5;
                pdf.addImage(footerImgBase64, 'PNG', margin, footerY, pageWidth - margin * 2, footerHeight);
            }
        };
        
        let y = 35; // Initial Y position after header

        const fechaMantenimiento = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();

        const tableStyles = { fontSize: 7, cellPadding: 0.8, lineWidth: 0.1, lineColor: 100 };
        const headStyles = { fontStyle: 'bold', fillColor: [230, 230, 230], textColor: 0 };


        // --- User Info Table ---
        pdf.autoTable({
            startY: y,
            theme: 'grid',
            styles: tableStyles,
            columnStyles: {
                0: { cellWidth: 58 },
                1: { cellWidth: 'auto' }
            },
            body: [
                [
                    {
                        content: '',
                        styles: {
                            cellPadding: 0,
                            valign: 'top',
                            minCellHeight: 21 // Approx height of right side
                        },
                        didParse: (data) => {
                            // Left-side table (Date & Semester)
                            (pdf as any).autoTable({
                                startY: data.cell.y + data.cell.padding('top'),
                                body: [
                                    [
                                        { content: 'FECHA', rowSpan: 2, styles: { ...headStyles, valign: 'middle', halign: 'center' } },
                                        { content: 'AÑO', styles: headStyles },
                                        { content: 'MES', styles: headStyles },
                                        { content: 'DIA', styles: headStyles }
                                    ],
                                    [
                                        { content: format(fechaMantenimiento, 'yyyy'), styles: { halign: 'center' } },
                                        { content: format(fechaMantenimiento, 'MM'), styles: { halign: 'center' } },
                                        { content: format(fechaMantenimiento, 'dd'), styles: { halign: 'center' } }
                                    ],
                                    [
                                        { content: 'Semestre', styles: headStyles },
                                        { content: acta.semestre || '', colSpan: 3, styles: { halign: 'center' } }
                                    ]
                                ],
                                theme: 'grid',
                                styles: tableStyles,
                                margin: { left: data.cell.x + data.cell.padding('left') },
                                tableWidth: data.cell.width - data.cell.padding('horizontal')
                            });
                        }
                    },
                    {
                        content: '',
                        styles: {
                            cellPadding: 0,
                            valign: 'top'
                        },
                        didParse: (data) => {
                             // Right-side table (User Details)
                            (pdf as any).autoTable({
                                startY: data.cell.y + data.cell.padding('top'),
                                body: [
                                    [{ content: 'Nombre de Usuario:', styles: headStyles }, { content: acta.nombreUsuario || '' }, { content: 'Cédula:', styles: headStyles }, { content: acta.cedula || '' }],
                                    [{ content: 'Cargo:', styles: headStyles }, { content: acta.cargo || '' }, { content: 'Nivel:', styles: headStyles }, { content: acta.nivel || '' }],
                                    [{ content: 'Sede:', styles: headStyles }, { content: acta.sede || '' }, { content: 'Piso:', styles: headStyles }, { content: acta.piso || '' }],
                                    [{ content: 'Teléfono:', styles: headStyles }, { content: acta.tel || '', colSpan: 3 }],
                                ],
                                theme: 'grid',
                                styles: tableStyles,
                                columnStyles: {
                                    0: { cellWidth: 28, fontStyle: 'bold' },
                                    1: { cellWidth: 'auto' },
                                    2: { cellWidth: 15, fontStyle: 'bold' },
                                    3: { cellWidth: 20 }
                                },
                                margin: { left: data.cell.x + data.cell.padding('left') },
                                tableWidth: data.cell.width - data.cell.padding('horizontal')
                            });
                        }
                    }
                ]
            ],
            didDrawPage: addPageContent
        });
        
        y = pdf.autoTable.previous.finalY + 3;
        
        // Equipment & Components Table
        const equiposBody = acta.equipos?.map(eq => [
            { content: eq.tipo.replace(/_/g, ' ') + ':', styles: { fontStyle: 'bold' } }, 
            { content: `Modelo: ${eq.modelo || ''}` },
            { content: `Serial: ${eq.serial || ''}` },
            { content: `Placa: ${eq.placa || ''}` }
        ]) || [];
        
        const componentesBody = [
            ComponentesEnum.map(comp => `${comp}: ${acta.componentes?.[comp] ? 'X' : ''}`),
            [{ content: `NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || 'NINGUNA'}`, colSpan: ComponentesEnum.length, styles: { cellPadding: 1, minCellHeight: 10 } }]
        ];

        pdf.autoTable({
            startY: y,
            theme: 'grid',
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { ...headStyles, halign: 'center' } }]],
            body: equiposBody,
            styles: tableStyles,
            headStyles: headStyles,
            margin: { top: headerHeight + 15 },
            didDrawPage: addPageContent
        });
        y = pdf.autoTable.previous.finalY;

        pdf.autoTable({
            startY: y,
            theme: 'grid',
            head: [[{ content: 'Componentes', colSpan: ComponentesEnum.length, styles: { ...headStyles, halign: 'center' } }]],
            body: componentesBody,
            styles: { ...tableStyles, halign: 'center' },
            bodyStyles: { halign: 'center' },
            margin: { top: headerHeight + 15 },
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
                margin: { top: headerHeight + 15 },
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
            theme: 'grid', styles: tableStyles, margin: {left: margin, right: margin, top: headerHeight + 15 }, didDrawPage: addPageContent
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
            theme: 'grid', styles: tableStyles, margin: {left: margin, right: margin, top: headerHeight + 15},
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

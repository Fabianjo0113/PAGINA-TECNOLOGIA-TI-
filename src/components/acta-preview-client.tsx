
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
            if (didDrawPage.pageNumber > 1) {
              pdf.addPage();
            }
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

        const drawPageHeader = () => {
            if (headerImgBase64) {
                pdf.addImage(headerImgBase64, 'PNG', margin, 5, pageWidth - margin * 2, headerHeight);
            }
             pdf.setFontSize(8);
             pdf.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2', pageWidth / 2, 31, { align: 'center' });
        }
        
        const drawPageFooter = () => {
             if (footerImgBase64) {
                const footerY = pageHeight - footerHeight - 5;
                pdf.addImage(footerImgBase64, 'PNG', margin, footerY, pageWidth - margin * 2, footerHeight);
            }
        }
        
        const checkPageBreak = (currentY: number) => {
            if (currentY > pageHeight - margin - footerHeight - 20) { // 20mm buffer
                pdf.addPage();
                drawPageHeader();
                drawPageFooter();
                return margin + headerHeight + 5;
            }
            return currentY;
        };

        // --- Start Drawing PDF ---
        drawPageHeader();
        drawPageFooter();

        let y = 35; 
        const tableStyles = { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0 };
        const headStyles = { fontStyle: 'bold' as const, fillColor: [230, 230, 230], textColor: 0 };
        
        // --- User & Date Info Table ---
        const fechaMantenimiento = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();
        const fechaTableBody = [
          [{ content: 'FECHA', colSpan: 3, styles: headStyles }],
          [
            { content: 'AÑO', styles: { ...headStyles, minCellWidth: 15 } }, 
            { content: 'MES', styles: { ...headStyles, minCellWidth: 15 } }, 
            { content: 'DIA', styles: { ...headStyles, minCellWidth: 15 } }
          ],
          [
            format(fechaMantenimiento, 'yyyy'), 
            format(fechaMantenimiento, 'MM'), 
            format(fechaMantenimiento, 'dd')
          ],
          [{ content: 'Semestre:', styles: { ...headStyles } }, { content: acta.semestre || '', colSpan: 2 }],
        ];

        const usuarioTableBody = [
          [{ content: 'Nombre de Usuario:', styles: { ...headStyles, cellWidth: 35 } }, { content: acta.nombreUsuario || '' }, { content: 'Cédula:', styles: { ...headStyles, cellWidth: 15 } }, { content: acta.cedula || '' }],
          [{ content: 'Cargo:', styles: headStyles }, { content: acta.cargo || '' }, { content: 'Nivel:', styles: headStyles }, { content: acta.nivel || '' }],
          [{ content: 'Sede:', styles: headStyles }, { content: acta.sede || '' }, { content: 'Piso:', styles: { ...headStyles, cellWidth: 15 } }, { content: acta.piso || '' }],
          [{ content: 'Teléfono:', styles: headStyles }, { content: acta.tel || '', colSpan: 3 }],
        ];
        
        // Using a single container table to manage columns
        pdf.autoTable({
          startY: y,
          body: [[
              {
                content: '', // Container for left table
                styles: { cellWidth: 50 },
                didParse: (data) => {
                    (pdf as any).autoTable({
                        body: fechaTableBody,
                        theme: 'grid', styles: { ...tableStyles, halign: 'center' },
                        margin: { top: data.cell.y, left: data.cell.x }, tableWidth: data.cell.width
                    });
                }
              },
              {
                content: '', // Container for right table
                styles: { cellWidth: pageWidth - 50 - (margin * 2) },
                didParse: (data) => {
                    (pdf as any).autoTable({
                        body: usuarioTableBody,
                        theme: 'grid', styles: tableStyles,
                        margin: { top: data.cell.y, left: data.cell.x }, tableWidth: data.cell.width
                    });
                }
              }
          ]],
          theme: 'plain', styles: { cellPadding: 0 }
        });
        y = pdf.autoTable.previous.finalY + 3;

        // --- Equipment & Components Table ---
        const equiposBody = (acta.equipos || []).map(eq => [
            { content: eq.tipo.replace(/_/g, ' ') + ':', styles: { fontStyle: 'bold' } }, 
            { content: `Modelo: ${eq.modelo || ''}` },
            { content: `Serial: ${eq.serial || ''}` },
            { content: `Placa: ${eq.placa || ''}` }
        ]);

        pdf.autoTable({
            startY: y,
            theme: 'grid',
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { ...headStyles, halign: 'center' } }]],
            body: equiposBody,
            styles: tableStyles,
            headStyles: headStyles,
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

        y = checkPageBreak(y);
        y = createTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks, y);
        y = checkPageBreak(y);
        y = createTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks, y);
        y = checkPageBreak(y);
        y = createTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks, y);
        y = checkPageBreak(y);
        y = createTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks, y);

        y = checkPageBreak(y);
        pdf.autoTable({
            startY: y,
            head: [[{ content: 'OBSERVACIONES', styles: { ...headStyles } }]],
            body: [[{ content: acta.observaciones || 'Sin observaciones.', styles: { minCellHeight: 20, valign: 'top' } }]],
            theme: 'grid', styles: tableStyles, margin: {left: margin, right: margin }
        });
        y = pdf.autoTable.previous.finalY + 5;
        
        y = checkPageBreak(y);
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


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
    // If it's already a data URL (like our signatures), return it directly.
    if (url.startsWith('data:image')) {
        return url;
    }
    try {
        // Use a CORS proxy for external URLs to prevent tainted canvas errors.
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        
        const response = await fetch(proxyUrl);

        if (!response.ok) {
            console.error(`Failed to fetch image from ${url} via proxy: ${response.status} ${response.statusText}`);
             // Fallback to direct fetch if proxy fails, though it might face CORS issues.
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
        
        const addPageContent = async (pdfDoc: jsPDF) => {
            if (headerImgBase64) {
                const headerImgProps = pdfDoc.getImageProperties(headerImgBase64);
                const headerAspectRatio = headerImgProps.height / headerImgProps.width;
                const headerPdfWidth = pageWidth - margin * 2;
                const headerPdfHeight = headerPdfWidth * headerAspectRatio;
                pdfDoc.addImage(headerImgBase64, 'PNG', margin, 5, headerPdfWidth, headerPdfHeight);
                
                pdfDoc.setFontSize(8);
                const titleYPosition = 5 + headerPdfHeight - 2; 
                pdfDoc.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2', pageWidth / 2, titleYPosition, { align: 'center' });
            }

            if (footerImgBase64) {
                const pageCount = (pdfDoc.internal as any).getNumberOfPages();
                for (let i = 1; i <= pageCount; i++) {
                    pdfDoc.setPage(i);
                    const footerImgProps = pdfDoc.getImageProperties(footerImgBase64);
                    const footerAspectRatio = footerImgProps.height / footerImgProps.width;
                    const footerPdfWidth = pageWidth - margin * 2;
                    const footerPdfHeight = footerPdfWidth * footerAspectRatio;
                    pdfDoc.addImage(footerImgBase64, 'PNG', margin, pageHeight - footerPdfHeight - 5, footerPdfWidth, footerPdfHeight);
                }
            }
        };

        await addPageContent(pdf);
        let y = 35; // Initial Y position after header
        
        // --- General Info using nested tables for layout ---
        const fechaData = [
            [{ content: 'FECHA', styles: { fontStyle: 'bold', halign: 'center', fillColor: [221, 221, 221] }, rowSpan: 2 }, 'AÑO', 'MES', 'DIA'],
            [
                acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'yyyy') : '',
                acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'MM') : '',
                acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'dd') : '',
            ],
            [{ content: 'Semestre', styles: { fontStyle: 'bold', fillColor: [221, 221, 221]} }, { content: acta.semestre || '', colSpan: 3 }],
        ];
        
        const userInfoData = [
            [{ content: `Nombre de Usuario:`, styles: {fontStyle: 'bold', fillColor: [221, 221, 221]} }, {content: acta.nombreUsuario || '', colSpan: 2}, { content: `Cédula:`, styles: {fontStyle: 'bold', fillColor: [221, 221, 221]} }, {content: acta.cedula || ''}],
            [{ content: `Cargo:`, styles: {fontStyle: 'bold', fillColor: [221, 221, 221]} }, {content: acta.cargo || '', colSpan: 2}, { content: `Nivel:`, styles: {fontStyle: 'bold', fillColor: [221, 221, 221]} }, {content: acta.nivel || ''}],
            [{ content: `Sede:`, styles: {fontStyle: 'bold', fillColor: [221, 221, 221]} }, {content: acta.sede || ''}, { content: `Piso:`, styles: {fontStyle: 'bold', fillColor: [221, 221, 221]} }, {content: acta.piso || ''}, { content: `Tel:`, styles: {fontStyle: 'bold', fillColor: [221, 221, 221]} }, {content: acta.tel || ''}],
        ];

        pdf.autoTable({
            startY: y,
            theme: 'plain',
            body: [
              [
                {
                  content: '',
                  styles: { cellWidth: 80, cellPadding: 0 },
                  hook: (data) => {
                    pdf.autoTable({
                      body: fechaData,
                      startY: data.cell.y,
                      margin: { left: data.cell.x },
                      tableWidth: 70,
                      theme: 'grid',
                      styles: { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                      headStyles: { fontStyle: 'bold', fillColor: [221, 221, 221], halign: 'center' },
                      bodyStyles: { halign: 'center' },
                      columnStyles: { 0: {cellWidth: 25, halign: 'left' } },
                    });
                  },
                },
                {
                  content: '',
                  styles: { cellWidth: 116, cellPadding: 0 },
                  hook: (data) => {
                    pdf.autoTable({
                      body: userInfoData,
                      startY: data.cell.y,
                      margin: { left: data.cell.x },
                      tableWidth: 116,
                      theme: 'grid',
                      styles: { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                      columnStyles: { 0: { cellWidth: 30 }, 2: { cellWidth: 10 }, 4: { cellWidth: 10 } },
                    });
                  },
                }
              ]
            ]
        });
        
        y = pdf.autoTable.previous.finalY + 2;
        
        // --- Equipos, Componentes, Novedad (Unified Table) ---
        const equiposBody = [
          [{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'center' } }]
        ];
        (acta.equipos || []).forEach(eq => {
            equiposBody.push([
                { content: `${eq.tipo.replace(/_/g, ' ')}:` },
                { content: `Modelo: ${eq.modelo || ''}` },
                { content: `Serial: ${eq.serial || ''}` },
                { content: `Placa: ${eq.placa || ''}` }
            ]);
        });
        const componentesText = ComponentesEnum.map(comp => `${comp}: ${acta.componentes?.[sanitizeTaskKey(comp)] ? 'X' : '__'}`).join('      ');
        equiposBody.push([{ content: componentesText, colSpan: 4, styles: { fontSize: 7, fontStyle: 'bold' } }]);
        equiposBody.push([{ content: `NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || ''}`, colSpan: 4, styles: { minCellHeight: 10, valign: 'top' } }]);

        pdf.autoTable({
            startY: y,
            body: equiposBody,
            theme: 'grid',
            styles: { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            didDrawPage: async (data) => { if (data.pageNumber > 1) await addPageContent(pdf) }
        });
        y = pdf.autoTable.previous.finalY;

        // --- Checklists ---
        const createTaskSection = (title: string, tasks: string[], data: any) => {
            const head = [[{ content: title, colSpan: 3, styles: { fontStyle: 'bold', fillColor: '#333333', textColor: '#FFFFFF', halign: 'center' } }]];
            const headDesc = [[
                { content: 'Descripción', styles: { fontStyle: 'bold', fillColor: '#EAEAEA' } },
                { content: 'APLICA', styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'center' } },
                { content: 'NO APLICA', styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'center' } }
            ]];
            const body = tasks.map(task => {
                const key = sanitizeTaskKey(task);
                return [
                    task,
                    { content: data[key]?.aplica ? 'X' : '', styles: { halign: 'center' } },
                    { content: data[key]?.noAplica ? 'X' : '', styles: { halign: 'center' } },
                ];
            });
            
            pdf.autoTable({
                startY: y,
                head: head.concat(headDesc),
                body: body,
                theme: 'grid',
                styles: { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                columnStyles: { 0: { cellWidth: 154 }, 1: { cellWidth: 21 }, 2: { cellWidth: 21 } },
                didDrawPage: async (data) => { if (data.pageNumber > 1) await addPageContent(pdf) }
            });
            y = pdf.autoTable.previous.finalY;
        };
        
        createTaskSection('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
        createTaskSection('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks);
        createTaskSection('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks);
        createTaskSection('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks);

        // --- Observaciones & Signatures ---
        pdf.autoTable({
            startY: y,
            body: [[{ content: 'OBSERVACIONES', colSpan: 2, styles: { fontStyle: 'bold', fillColor: '#EAEAEA' } }]],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            didDrawPage: async (data) => { if (data.pageNumber > 1) await addPageContent(pdf) }
        });
        y = pdf.autoTable.previous.finalY;
        pdf.autoTable({
            startY: y,
            body: [[{ content: acta.observaciones || 'Sin observaciones.', styles: { minCellHeight: 20, valign: 'top' } }]],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            didDrawPage: async (data) => { if (data.pageNumber > 1) await addPageContent(pdf) }
        });
        y = pdf.autoTable.previous.finalY + 5;
        
        pdf.autoTable({
            startY: y,
            body: [
                [{ content: firmaRecibiImg ? { image: firmaRecibiImg, width: 60, height: 25 } : '', styles: { minCellHeight: 30, halign: 'center' } }, { content: firmaEntregaImg ? { image: firmaEntregaImg, width: 60, height: 25 } : '', styles: { minCellHeight: 30, halign: 'center' } }],
                [{ content: `Recibí a conformidad:\n${acta.firmaRecibiNombre || ''}\nC.C:`, styles: { halign: 'center', minCellHeight: 15, valign: 'top' } }, { content: `Entrega a conformidad:\n${acta.firmaEntregaNombre || ''}\nC.C:`, styles: { halign: 'center', minCellHeight: 15, valign: 'top' } }],
            ],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 0 },
            didDrawPage: async (data) => { if (data.pageNumber > 1) await addPageContent(pdf) }
        });

        // Add footer to all pages again after content is added
        await addPageContent(pdf);
        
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

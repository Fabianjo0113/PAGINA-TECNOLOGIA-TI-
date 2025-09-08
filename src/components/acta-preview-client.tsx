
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
            // Fallback to direct fetch if proxy fails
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
             let headerPdfHeight = 0;
             if (headerImgBase64) {
                const headerImgProps = pdf.getImageProperties(headerImgBase64);
                const headerAspectRatio = headerImgProps.height / headerImgProps.width;
                headerPdfHeight = (pageWidth - margin * 2) * headerAspectRatio;
                pdf.addImage(headerImgBase64, 'PNG', margin, 5, pageWidth - margin*2, headerPdfHeight);
            }
            
            pdf.setFontSize(8);
            const titleYPosition = 5 + headerPdfHeight + 2; // Position below header with a small gap
            pdf.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2', pageWidth / 2, titleYPosition, { align: 'center' });
            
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
        
        const infoBody = [
          [
            { content: 'FECHA', styles: { fontStyle: 'bold', fillColor: '#EAEAEA', valign: 'middle', halign: 'center' }, rowSpan: 2 },
            { content: 'AÑO', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#EAEAEA' } },
            { content: 'MES', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#EAEAEA' } },
            { content: 'DIA', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#EAEAEA' } },
            { content: `Nombre de Usuario: ${acta.nombreUsuario || ''}`, colSpan: 6, styles: { fontStyle: 'bold' } },
            { content: `Cédula: ${acta.cedula || ''}`, colSpan: 2, styles: { fontStyle: 'bold' } },
          ],
          [
            { content: acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'yyyy') : '', styles: { halign: 'center' } },
            { content: acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'MM') : '', styles: { halign: 'center' } },
            { content: acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'dd') : '', styles: { halign: 'center' } },
            { content: `Cargo: ${acta.cargo || ''}`, colSpan: 6, styles: { fontStyle: 'bold' } },
            { content: `Nivel: ${acta.nivel || ''}`, colSpan: 2, styles: { fontStyle: 'bold' } },
          ],
           [
            { content: 'Semestre', styles: { fontStyle: 'bold', halign: 'center', valign: 'middle', fillColor: '#EAEAEA' } },
            { content: acta.semestre || '', colSpan: 3, styles: { halign: 'center' } },
            { content: `Sede: ${acta.sede || ''}`, colSpan: 4, styles: { fontStyle: 'bold' } },
            { content: `Piso: ${acta.piso || ''}`, colSpan: 2, styles: { fontStyle: 'bold' } },
            { content: `Tel: ${acta.tel || ''}`, colSpan: 2, styles: { fontStyle: 'bold' } },
           ]
        ];

        pdf.autoTable({
          startY: y,
          body: infoBody,
          theme: 'grid',
          styles: { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 10, valign: 'middle' },
          columnStyles: {
              0: { cellWidth: 35 }, 1: { cellWidth: 15 }, 2: { cellWidth: 15 }, 3: { cellWidth: 15 },
              4: { cellWidth: 'auto' }, 5: { cellWidth: 'auto' }, 6: { cellWidth: 'auto' }, 7: { cellWidth: 'auto' }, 8: { cellWidth: 'auto' }, 9: { cellWidth: 'auto' },
              10: { cellWidth: 'auto' }, 11: { cellWidth: 'auto' }
          }
        });
        y = pdf.autoTable.previous.finalY + 2;


        const tableBody = [];
        tableBody.push([{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'center' } }]);
        (acta.equipos || []).forEach(eq => {
            tableBody.push([ { content: `${eq.tipo.replace(/_/g, ' ')}:` }, { content: `Modelo: ${eq.modelo || ''}` }, { content: `Serial: ${eq.serial || ''}` }, { content: `Placa: ${eq.placa || ''}` } ]);
        });
        const componentesText = ComponentesEnum.map(comp => `${comp}: ${acta.componentes?.[sanitizeTaskKey(comp)] ? 'X' : '☐'}`).join('   ');
        tableBody.push([{ content: componentesText, colSpan: 4, styles: { fontSize: 7, fontStyle: 'bold' } }]);
        tableBody.push([{ content: `NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || 'NINGUNA'}`, colSpan: 4, styles: { minCellHeight: 10, valign: 'top' } }]);
        
        const createTaskSection = (title: string, tasks: string[], data: any) => {
            tableBody.push([{ content: title, colSpan: 4, styles: { fontStyle: 'bold', fillColor: '#333333', textColor: '#FFFFFF', halign: 'center' } }]);
            tableBody.push([{ content: 'Descripción', styles: { fontStyle: 'bold', fillColor: '#EAEAEA' } }, { content: 'APLICA', styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'center' } }, { content: 'NO APLICA', styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'center' } }]);
            tasks.forEach(task => {
                const key = sanitizeTaskKey(task);
                tableBody.push([ task, { content: data[key]?.aplica ? 'X' : '', styles: { halign: 'center' } }, { content: data[key]?.noAplica ? 'X' : '', styles: { halign: 'center' } } ]);
            });
        };

        createTaskSection('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
        createTaskSection('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks);
        createTaskSection('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks);
        createTaskSection('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks);

        tableBody.push([{ content: 'OBSERVACIONES', colSpan: 4, styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'left' } }]);
        tableBody.push([{ content: acta.observaciones || 'Sin observaciones.', colSpan: 4, styles: { minCellHeight: 20, valign: 'top' } }]);
        

        pdf.autoTable({
            startY: y,
            body: tableBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 10, valign: 'middle' },
            columnStyles: { 0: { cellWidth: 120 }, 1: { cellWidth: 25 }, 2: { cellWidth: 25 }, 3: { cellWidth: 'auto' } },
            didDrawPage: (data) => { if (data.pageNumber > 1) addPageContent(data) }
        });

        y = pdf.autoTable.previous.finalY + 5;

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
            theme: 'grid', styles: { fontSize: 8, cellPadding: 2 }, margin: {left: margin, right: margin},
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

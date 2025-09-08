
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
            fetchImageAsBase64("https://i.ibb.co/VWKHwtkh/logo-mutualser.png"),
            fetchImageAsBase64("https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png"),
            fetchImageAsBase64(acta.firmaRecibiFirma || ''),
            fetchImageAsBase64(acta.firmaEntregaFirma || '')
        ]);
        
        const addPageContent = (didDrawPage: any) => {
            // Header Image
            if (headerImgBase64) {
                 pdf.addImage(headerImgBase64, 'PNG', pageWidth - margin - 50, 5, 40, 20);
            }
             // Logos
            const icontecLogo = 'https://i.ibb.co/jDN7Ymg/icontec.png';
            const iqnetLogo = 'https://i.ibb.co/sK6Y0vT/iqnet.png';
            const [icontecBase64, iqnetBase64] = await Promise.all([fetchImageAsBase64(icontecLogo), fetchImageAsBase64(iqnetLogo)]);
            if (icontecBase64 && iqnetBase64) {
                pdf.addImage(icontecBase64, 'PNG', margin, 15, 20, 20);
                pdf.addImage(iqnetBase64, 'PNG', margin + 22, 15, 20, 20);
            }
            
            pdf.setFontSize(8);
            pdf.text('FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS 2a vuelta', pageWidth / 2, 25, { align: 'center' });
            
            // Footer Image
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
        
        // --- Main Content Table ---
        const tableBody = [];

        // "Datos del Equipo y dispositivos" Header
        tableBody.push([{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'center' } }]);

        // Equipment Rows
        (acta.equipos || []).forEach(eq => {
            tableBody.push([
                { content: `${eq.tipo.replace(/_/g, ' ')}:` },
                { content: `Modelo: ${eq.modelo || ''}` },
                { content: `Serial: ${eq.serial || ''}` },
                { content: `Placa: ${eq.placa || ''}` }
            ]);
        });
        
        // Components Row
        const componentesText = ComponentesEnum.map(comp => `${comp}: ${acta.componentes?.[sanitizeTaskKey(comp)] ? '✔' : '☐'}`).join('   ');
        tableBody.push([{ content: componentesText, colSpan: 4, styles: { fontSize: 7, fontStyle: 'bold' } }]);

        // "Novedad Encontrada" Row
        tableBody.push([{ content: `NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || 'NINGUNA'}`, colSpan: 4, styles: { minCellHeight: 10, valign: 'top' } }]);
        
        const createTaskSection = (title: string, tasks: string[], data: any) => {
            tableBody.push([{ content: title, colSpan: 4, styles: { fontStyle: 'bold', fillColor: '#333333', textColor: '#FFFFFF', halign: 'center' } }]);
            tableBody.push([{ content: 'Descripción', styles: { fontStyle: 'bold', fillColor: '#EAEAEA' } }, { content: 'APLICA', colSpan: 2, styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'center' } }, { content: 'NO APLICA', styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'center' } }]);
            tasks.forEach(task => {
                const key = sanitizeTaskKey(task);
                tableBody.push([
                    task,
                    { content: data[key]?.aplica ? 'X' : '', colSpan: 2, styles: { halign: 'center' } },
                    { content: data[key]?.noAplica ? 'X' : '', styles: { halign: 'center' } }
                ]);
            });
        };

        createTaskSection('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
        createTaskSection('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks);
        createTaskSection('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks);
        createTaskSection('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks);

        // "Observaciones" Section
        tableBody.push([{ content: 'OBSERVACIONES', colSpan: 4, styles: { fontStyle: 'bold', fillColor: '#EAEAEA', halign: 'left' } }]);
        tableBody.push([{ content: acta.observaciones || 'Sin observaciones.', colSpan: 4, styles: { minCellHeight: 20, valign: 'top' } }]);
        

        pdf.autoTable({
            startY: y,
            body: tableBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 10, valign: 'middle' },
            columnStyles: {
                0: { cellWidth: 50 },
                1: { cellWidth: 50 },
                2: { cellWidth: 50 },
                3: { cellWidth: 'auto' },
            },
            didParseCell: (data) => {
                // To handle the merged APLICA/NO APLICA columns for task headers
                if (data.row.section === 'head' && data.cell.raw === 'APLICA') {
                   data.cell.styles.halign = 'center';
                }
            },
            didDrawPage: (data) => { if (data.pageNumber > 1) addPageContent(data) }
        });

        y = pdf.autoTable.previous.finalY + 5;

        // Signatures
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

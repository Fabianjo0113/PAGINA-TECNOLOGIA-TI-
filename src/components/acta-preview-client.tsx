
"use client";

import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { ActaPreview } from './acta-preview';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

// Function to fetch an image and convert it to a base64 data URI
const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        // If it's already a data URL or a blob URL, fetch it directly
        if (url.startsWith('data:image') || url.startsWith('blob:')) {
            const response = await fetch(url);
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
        }
        
        // For external URLs, fetch them directly without a proxy
        const response = await fetch(url);
        
        if (!response.ok) {
            console.error(`Failed to fetch image from ${url}. Status: ${response.status} ${response.statusText}`);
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

  // The dates are received as ISO strings. We convert them to Date objects for consistent handling.
  const acta: ActaData & { id: string } = {
    ...serializableActa,
    fechaCreacion: serializableActa.fechaCreacion ? new Date(serializableActa.fechaCreacion) : undefined,
    fechaMantenimiento: serializableActa.fechaMantenimiento ? new Date(serializableActa.fechaMantenimiento) : undefined,
  };
  
    const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'letter',
        });
        const margin = 15;
        const pageWidth = pdf.internal.pageSize.getWidth();
        let y = margin;
        
        const [headerImgBase64, footerImgBase64, firmaRecibiBase64, firmaEntregaBase64] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/hRmNq6qD/Imagen4.png"),
            fetchImageAsBase64("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
            fetchImageAsBase64(acta.firmaRecibiFirma || ''),
            fetchImageAsBase64(acta.firmaEntregaFirma || '')
        ]);

        // Add Header & Footer
        const addHeaderAndFooter = () => {
            if (headerImgBase64) {
                const imgProps = pdf.getImageProperties(headerImgBase64);
                const aspectRatio = imgProps.height / imgProps.width;
                const pdfWidth = pdf.internal.pageSize.getWidth();
                pdf.addImage(headerImgBase64, 'PNG', 0, 0, pdfWidth, pdfWidth * aspectRatio);
            }
            if (footerImgBase64) {
                 const footerProps = pdf.getImageProperties(footerImgBase64);
                const footerAspectRatio = footerProps.height / footerProps.width;
                const footerPdfWidth = pdf.internal.pageSize.getWidth();
                pdf.addImage(footerImgBase64, 'PNG', 0, pdf.internal.pageSize.getHeight() - (footerPdfWidth * footerAspectRatio), footerPdfWidth, footerPdfWidth * footerAspectRatio);
            }
        };

        addHeaderAndFooter();
        y += headerImgBase64 ? 30 : 20;

        // Title and Consecutivo
        pdf.setFontSize(14).setFont('helvetica', 'bold');
        pdf.text("FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", pageWidth / 2, y, { align: 'center' });
        y += 7;
        pdf.setFontSize(12).setTextColor(255, 0, 0);
        pdf.text(`CONSECUTIVO: ${acta.consecutivo}`, pageWidth / 2, y, { align: 'center' });
        y += 10;
        pdf.setTextColor(0);

        // AutoTable for user info
        (pdf as any).autoTable({
            startY: y,
            body: [
                [{content: 'Información del Usuario', colSpan: 4, styles: { fontStyle: 'bold', fillColor: [220, 220, 220]}}],
                ['Fecha Mantenimiento:', acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), 'PPP', {locale: es}) : 'N/A', 'Semestre:', acta.semestre || 'N/A'],
                ['Nombre Usuario:', acta.nombreUsuario || 'N/A', 'Cédula:', acta.cedula || 'N/A'],
                ['Cargo:', acta.cargo || 'N/A', 'Nivel:', acta.nivel || 'N/A'],
                ['Sede:', acta.sede || 'N/A', 'Piso:', acta.piso || 'N/A'],
                ['Teléfono:', acta.tel || 'N/A', '', ''],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 },
        });

        y = (pdf as any).lastAutoTable.finalY + 7;

        // Equipos
        (pdf as any).autoTable({
            startY: y,
            head: [['Tipo', 'Modelo', 'Serial', 'Placa']],
            body: acta.equipos?.map(e => [e.tipo, e.modelo, e.serial, e.placa]),
            headStyles: { fillColor: [220, 220, 220], fontStyle: 'bold'},
            theme: 'striped',
        });
        y = (pdf as any).lastAutoTable.finalY + 7;
        
        // Checklist
        const checkListBody = Object.entries(acta.hardwareSoftwareTasks || {})
            .map(([key, value]) => [key.replace(/_/g, ' '), value.aplica ? 'X' : '', value.noAplica ? 'X' : '']);
        
        (pdf as any).autoTable({
            startY: y,
            head: [['Tarea', 'Aplica', 'No Aplica']],
            body: checkListBody,
            headStyles: { fillColor: [220, 220, 220], fontStyle: 'bold' },
            theme: 'striped',
        });
        y = (pdf as any).lastAutoTable.finalY + 7;
        
        // Observaciones y Novedades
         (pdf as any).autoTable({
            startY: y,
            body: [
                [{ content: 'Observaciones', styles: { fontStyle: 'bold' } }, acta.observaciones || 'N/A'],
                [{ content: 'Novedad Encontrada', styles: { fontStyle: 'bold' } }, acta.novedadEncontrada || 'N/A'],
            ],
            theme: 'grid'
        });
        y = (pdf as any).lastAutoTable.finalY + 10;
        
        // Signatures
        const signatureY = y;
        const addSignature = (base64: string | null, x: number, yPos: number, label: string) => {
            if (base64) {
                 try {
                     pdf.addImage(base64, 'PNG', x, yPos, 60, 20);
                 } catch (e) {
                     console.error("Error adding signature image to PDF", e);
                 }
            }
            pdf.line(x - 5, yPos + 25, x + 65, yPos + 25);
            pdf.text(label, x + 30, yPos + 30, { align: 'center' });
        }
        addSignature(firmaEntregaBase64, margin, signatureY, `Entrega:\n${acta.firmaEntregaNombre}`);
        addSignature(firmaRecibiBase64, pageWidth - margin - 70, signatureY, `Recibe:\n${acta.firmaRecibiNombre}`);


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
        <ActaPreview acta={acta} />
      </div>
    </div>
  );
}

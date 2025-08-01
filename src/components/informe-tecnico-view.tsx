
"use client";

import { InformeTecnicoForm } from '@/components/informe-tecnico-form';
import type { InformeTecnicoData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Printer, ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface InformeTecnicoViewProps {
    informe: InformeTecnicoData;
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
        if (url.startsWith('data:')) {
            return url;
        }
        if (url.startsWith('blob:')) {
            const response = await fetch(url);
            const blob = await response.blob();
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result as string);
                reader.onerror = reject;
                reader.readAsDataURL(blob);
            });
        }
      
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
  
        if (!response.ok) {
            console.error(`Failed to fetch image from ${url} via proxy: ${response.status} ${response.statusText}`);
            return null;
        }
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
      console.error("Error fetching or converting image:", error);
      return null;
    }
};


export function InformeTecnicoView({ informe }: InformeTecnicoViewProps) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handlePrint = async () => {
        setIsDownloading(true);
        toast({ title: "Generando PDF...", description: "Por favor espera." });

        try {
            const pdf = new jsPDF({
                orientation: 'p',
                unit: 'mm',
                format: 'letter',
            });
            const margin = 10;
            const footerHeight = 15;
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const contentWidth = pageWidth - margin * 2;
            
            const [
                headerImageBase64,
                firmaEntregaBase64,
                firmaRecibeBase64,
                pieDePaginaBase64
            ] = await Promise.all([
                fetchImageAsBase64("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
                fetchImageAsBase64(informe.entregaFirma || ''),
                fetchImageAsBase64(informe.recibeFirma || ''),
                fetchImageAsBase64("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png")
            ]);
            
            if (!headerImageBase64) throw new Error("No se pudo cargar la imagen del encabezado.");

            const imgProps = pdf.getImageProperties(headerImageBase64);
            const headerImgHeight = (contentWidth * imgProps.height) / imgProps.width;
            const headerHeight = headerImgHeight + margin + 5;
            let y = headerHeight;


            // Add the quality system header table
            (pdf as any).autoTable({
                startY: y,
                body: [
                    [
                        { content: 'SISTEMA DE CALIDAD', rowSpan: 2, styles: { fontStyle: 'bold', valign: 'top' } },
                        { content: 'EDICIÓN:', styles: { } },
                        { content: 'CÓDIGO:', styles: { } },
                    ],
                    [
                        { content: 'FORMATO INFORME TÉCNICO DIAGNOSTICO EQUIPO DE CÓMPUTO', rowSpan: 2, styles: { fontStyle: 'bold', valign: 'top' } },
                        { content: 'FECHA: 08-03-2019', styles: { } },
                    ],
                    [
                        { content: '' }, // Empty cell under SISTEMA DE CALIDAD
                        { content: 'PAGINA 1 DE 3', styles: { } },
                    ]
                ],
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 },
                columnStyles: {
                    0: { cellWidth: contentWidth * 0.25 },
                    1: { cellWidth: contentWidth * 0.5 },
                    2: { cellWidth: contentWidth * 0.25 }
                },
                margin: { left: margin, right: margin }
            });

            y = (pdf as any).lastAutoTable.finalY + 5;


            (pdf as any).autoTable({
                startY: y,
                body: [
                    [{ content: `Fecha del informe: ${informe.fechaInforme ? format(new Date(informe.fechaInforme), 'PPP', { locale: es }) : 'N/A'}`, styles: { cellWidth: contentWidth / 3 } },
                     { content: `Ciudad: ${informe.ciudad || 'N/A'}`, styles: { cellWidth: contentWidth / 3 } },
                     { content: `Doc. Identidad: ${informe.documentoIdentidad || 'N/A'}`, styles: { cellWidth: contentWidth / 3 } }],
                    [{ content: `Nombre del Trabajador: ${informe.nombreTrabajador || 'N/A'}` },
                     { content: `Cargo del Trabajador: ${informe.cargoTrabajador || 'N/A'}`, colSpan: 2 }],
                    [{ content: `Nombre del Auxiliar de Servicios TI: ${informe.nombreAuxiliar || 'N/A'}` },
                     { content: `Oficina de trabajo: ${informe.oficinaTrabajo || 'N/A'}`, colSpan: 2 }],
                    [{ content: `Fecha de entrega de equipo: ${informe.fechaEntregaEquipo ? format(new Date(informe.fechaEntregaEquipo), 'PPP', { locale: es }) : 'N/A'}` },
                     { content: `Tiene Acta de responsabilidad de equipo: SI (${informe.tieneActa === 'si' ? 'X' : ''}) NO (${informe.tieneActa === 'no' ? 'X' : ''})`, colSpan: 2 }],
                    [{ content: `Fecha y hora del evento que ocasionó el daño: ${informe.fechaHoraEvento ? format(new Date(informe.fechaHoraEvento), 'PPP', { locale: es }) : ''} ${informe.horaEvento || ''}` },
                     { content: `Lugar donde ocurrió el evento: ${informe.lugarEvento || 'N/A'}`, colSpan: 2 }],
                ],
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: 0 },
                margin: { left: margin, right: margin }
            });

            y = (pdf as any).lastAutoTable.finalY + 5;
            
            const eventosBody = Object.entries(informe.eventos || {})
                .filter(([_, value]) => value)
                .map(([key]) => [{ content: `[X] ${key}` }]);
            if (informe.otroEvento) eventosBody.push([{ content: `[X] Otro: ${informe.otroEvento}` }]);

            (pdf as any).autoTable({
              startY: y,
              head: [['Forma del evento']],
              body: [
                  [{ content: `Descripción: ${informe.descripcion || 'N/A'}` }],
                  ...eventosBody
              ],
              theme: 'grid',
              styles: { fontSize: 8, cellPadding: 1.5 },
              headStyles: { fontStyle: 'bold', fillColor: [220, 220, 220] },
              margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;

            (pdf as any).autoTable({
              startY: y,
              head: [['Partes del equipo de cómputo que se afectaron']],
              body: [
                  ...Object.entries(informe.partesAfectadas || {}).filter(([_, v]) => v).map(([k]) => [k]),
                  ...(informe.otraParteCual ? [[`Otra: ${informe.otraParteCual}`]] : [])
              ],
              theme: 'grid', styles: { fontSize: 8, cellPadding: 1.5 },
              headStyles: { fontStyle: 'bold', fillColor: [220, 220, 220] },
              margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;

            const addSection = (title: string, content: string) => {
                const textLines = pdf.splitTextToSize(content || 'N/A', contentWidth - 4); // Use contentWidth and account for padding
                const textHeight = textLines.length * (pdf.getFontSize() * 0.352778); // Convert pt to mm
                const headerHeightTable = 8;
                const cellPadding = 3;
                const totalHeight = headerHeightTable + textHeight + cellPadding;

                if (y + totalHeight > pageHeight - footerHeight - margin) {
                    pdf.addPage();
                    y = headerHeight;
                }

                (pdf as any).autoTable({
                    startY: y,
                    head: [[title]],
                    body: [[content || 'N/A']],
                    theme: 'grid', styles: { fontSize: 8, cellPadding: 1.5, cellWidth: 'wrap' },
                    headStyles: { fontStyle: 'bold', fillColor: [220, 220, 220] },
                    margin: { left: margin, right: margin }
                });
                y = (pdf as any).lastAutoTable.finalY + 5;
            };

            addSection("DIAGNOSTICO TECNICO DETALLADO AUXILIAR TI", informe.diagnosticoTecnico || 'N/A');
            addSection("ACCIÓN RECOMENDADA", informe.accionRecomendada || 'N/A');

            // Photos
            if (informe.fotos && informe.fotos.length > 0) {
                addSection("FOTOS", "");
                const photoPromises = informe.fotos.map(fetchImageAsBase64);
                const photoBase64s = await Promise.all(photoPromises);
                
                let photoX = margin;
                const photoSize = (contentWidth - 10) / 3; // 3 photos per row with some gap
                for (const base64 of photoBase64s) {
                    if (base64) {
                        if (y + photoSize > pageHeight - footerHeight - margin) {
                            pdf.addPage();
                            y = headerHeight;
                        }
                        if (photoX + photoSize > pageWidth - margin) {
                            y += photoSize + 5;
                            photoX = margin;
                             if (y + photoSize > pageHeight - footerHeight - margin) {
                                pdf.addPage();
                                y = headerHeight;
                            }
                        }
                        pdf.addImage(base64, 'JPEG', photoX, y, photoSize, photoSize);
                        photoX += photoSize + 5;
                    }
                }
                y += photoSize + 5;
            }

            // Signatures
            let signatureY = y;
            if (signatureY + 50 > pageHeight - footerHeight - margin) { // Estimate signature block height
              pdf.addPage();
              signatureY = headerHeight;
            }
            pdf.text("Entrega:", margin, signatureY);
            pdf.text("Recibe:", pageWidth / 2 + margin / 2, signatureY);
            
            if (firmaEntregaBase64) pdf.addImage(firmaEntregaBase64, 'PNG', margin, signatureY + 2, 60, 30);
            if (firmaRecibeBase64) pdf.addImage(firmaRecibeBase64, 'PNG', pageWidth / 2 + margin / 2, signatureY + 2, 60, 30);

            pdf.setLineWidth(0.5);
            pdf.line(margin, signatureY + 35, margin + 80, signatureY + 35);
            pdf.line(pageWidth / 2 + margin / 2, signatureY + 35, pageWidth / 2 + margin / 2 + 80, signatureY + 35);
            pdf.text(informe.entregaNombre || '', margin, signatureY + 40);
            pdf.text(informe.entregaCargo || '', margin, signatureY + 45);
            pdf.text(informe.recibeNombre || '', pageWidth / 2 + margin / 2, signatureY + 40);
            pdf.text(informe.recibeCargo || '', pageWidth / 2 + margin / 2, signatureY + 45);

            // Footer and Header on all pages
            const totalPages = (pdf as any).internal.getNumberOfPages();
            for (let i = 1; i <= totalPages; i++) {
                pdf.setPage(i);
                // Header
                if (headerImageBase64) {
                    pdf.addImage(headerImageBase64, 'PNG', margin, margin, contentWidth, headerImgHeight);
                }
                // Footer
                if (pieDePaginaBase64) {
                    const footerImgProps = pdf.getImageProperties(pieDePaginaBase64);
                    const footerAspectRatio = footerImgProps.height / footerImgProps.width;
                    const footerPdfHeight = contentWidth * footerAspectRatio;
                    pdf.addImage(pieDePaginaBase64, 'PNG', margin, pageHeight - margin - footerPdfHeight, contentWidth, footerPdfHeight);
                }
            }

            const safeConsecutivo = informe.consecutivo ? informe.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : informe.id;
            pdf.save(`informe-tecnico-${safeConsecutivo}.pdf`);
            toast({ title: "PDF Generado", description: "El informe se ha descargado." });

        } catch (error) {
            console.error("Error generating PDF:", error);
            toast({ title: "Error", description: "No se pudo generar el PDF. " + (error instanceof Error ? error.message : ''), variant: "destructive" });
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="informe-tecnico-container">
            <div className="container mx-auto py-6 px-4 print-hide">
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
                    <Button variant="outline" asChild>
                        <Link href="/gestion-actas/informe-tecnico/historial">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
                        </Link>
                    </Button>
                    <h1 className="text-xl md:text-2xl font-bold text-center sm:text-left flex-grow">
                        Detalle del Informe: {informe.consecutivo}
                    </h1>
                    <Button onClick={handlePrint} disabled={isDownloading}>
                        {isDownloading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
                          </>
                        ) : (
                          <>
                            <Printer className="mr-2 h-4 w-4" /> Imprimir / Guardar PDF
                          </>
                        )}
                    </Button>
                </div>
            </div>
            <InformeTecnicoForm initialData={informe} readOnly={true} />
        </div>
    );
}

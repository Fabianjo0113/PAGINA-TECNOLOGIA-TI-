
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
        if (url.startsWith('data:image')) {
            return url;
        }
        if (url.startsWith('blob:')) {
            // This path is problematic and should ideally be avoided by converting blobs to base64 upon upload.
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
        // Use a CORS proxy for external URLs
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
            
            let y = margin;
            
            if (headerImageBase64) {
              const headerImgProps = pdf.getImageProperties(headerImageBase64);
              const headerImgHeight = (contentWidth * headerImgProps.height) / headerImgProps.width;
              pdf.addImage(headerImageBase64, 'PNG', margin, y, contentWidth, headerImgHeight);
              y += headerImgHeight + 2; 
            }
            
            // --- HEADER TABLE ---
            (pdf as any).autoTable({
                startY: y,
                body: [
                    [
                        { content: 'SISTEMA DE CALIDAD', rowSpan: 2, styles: { halign: 'left', valign: 'top', fontStyle: 'bold', fontSize: 8 } },
                        { content: 'EDICIÓN:', styles: { fontSize: 8 } },
                        { content: 'CÓDIGO:', styles: { fontSize: 8 } },
                    ],
                    [
                        { content: 'FORMATO INFORME TÉCNICO DIAGNOSTICO EQUIPO DE CÓMPUTO', styles: { fontStyle: 'bold', fontSize: 8 } },
                        { content: 'FECHA: 08-03-2019', styles: { fontSize: 8 } },
                    ],
                ],
                theme: 'grid',
                styles: { cellPadding: 1.5, lineWidth: 0.1, lineColor: [100, 100, 100] },
                tableWidth: 'auto',
                columnStyles: {
                    0: { cellWidth: contentWidth * 0.25 },
                    1: { cellWidth: contentWidth * 0.50 },
                    2: { cellWidth: contentWidth * 0.25 },
                },
                margin: { left: margin, right: margin }
            });

            y = (pdf as any).lastAutoTable.finalY + 5; 

            const addAutoTableWithPageCheck = (options: any) => {
                const headerAndFooterHeight = 40; // Approximate height for header/footer
                (pdf as any).autoTable({
                    ...options,
                    startY: y,
                    pageBreak: 'auto',
                    didDrawPage: (data: any) => {
                        y = data.cursor?.y ?? margin;
                    },
                    margin: { top: margin, bottom: footerHeight }
                });
                y = (pdf as any).lastAutoTable.finalY + 3;
            };

            const addSectionWithPageCheck = (title: string, content: string) => {
                const textLines = pdf.splitTextToSize(content || 'N/A', contentWidth - 4); // Subtract padding
                const textHeight = textLines.length * (pdf.getFontSize() * 0.45); // Approximate line height
                const headerHeight = 8;
                const cellPadding = 4;
                const totalHeight = headerHeight + textHeight + cellPadding;
            
                if (y + totalHeight > pageHeight - footerHeight - margin) {
                    pdf.addPage();
                    y = margin;
                }
                
                addAutoTableWithPageCheck({
                    head: [[title]],
                    body: [[content || 'N/A']],
                    theme: 'grid',
                    styles: { fontSize: 8, cellPadding: 1.5, cellWidth: 'wrap' },
                    headStyles: { fontStyle: 'bold', fillColor: [220, 220, 220] },
                });
            };

            // ---- Content Generation ----

            addAutoTableWithPageCheck({
                body: [
                    [
                        { content: `Fecha del Informe: ${informe.fechaInforme ? format(new Date(informe.fechaInforme), 'PPP', { locale: es }) : 'N/A'}` },
                        { content: `Ciudad: ${informe.ciudad || 'N/A'}` },
                        { content: `Doc. Identidad: ${informe.documentoIdentidad || 'N/A'}` }
                    ],
                    [
                        { content: `Nombre del Trabajador: ${informe.nombreTrabajador || 'N/A'}`, colSpan: 2 },
                        { content: `Cargo del Trabajador: ${informe.cargoTrabajador || 'N/A'}` }
                    ],
                    [
                        { content: `Nombre del Auxiliar de Servicios TI: ${informe.nombreAuxiliar || 'N/A'}`, colSpan: 2 },
                        { content: `Oficina de trabajo: ${informe.oficinaTrabajo || 'N/A'}` }
                    ],
                    [
                        { content: `Fecha de entrega de equipo: ${informe.fechaEntregaEquipo ? format(new Date(informe.fechaEntregaEquipo), 'PPP', { locale: es }) : 'N/A'}`, colSpan: 2 },
                        { content: `Tiene Acta de responsabilidad de equipo: SI (${informe.tieneActa === 'si' ? 'X' : ' '}) NO (${informe.tieneActa === 'no' ? 'X' : ' '})`},
                    ],
                    [
                        { content: `Fecha y hora del evento que ocasionó el daño: ${informe.fechaHoraEvento ? format(new Date(informe.fechaHoraEvento), 'PPP', { locale: es }) : ''} ${informe.horaEvento || ''}` },
                        { content: `Lugar donde ocurrió el evento: ${informe.lugarEvento || 'N/A'}`, colSpan: 2 }
                    ],
                ],
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1.5, lineWidth: 0.1, lineColor: [100, 100, 100] },
            });

            const eventosSeleccionados = Object.entries(informe.eventos || {}).filter(([_, value]) => value).map(([key]) => `[X] ${key}`);
            if (informe.otroEvento) eventosSeleccionados.push(`[X] Otro: ${informe.otroEvento}`);
            
            const partesAfectadas = Object.entries(informe.partesAfectadas || {}).filter(([_, v]) => v).map(([k]) => k);
            if (informe.otraParteCual) partesAfectadas.push(`Otra: ${informe.otraParteCual}`);

            addAutoTableWithPageCheck({
                head: [[{ content: "Forma del evento: Seleccione una o más opciones sobre cómo ocurrió el evento.", colSpan: 2, styles: { fillColor: [240, 240, 240], textColor: 0, fontStyle: 'bold' } }]],
                body: [
                    ...eventosSeleccionados.map(e => [{ content: e, colSpan: 2, styles: { cellPadding: 1 } }]),
                    [{ content: `Descripción: ${informe.descripcion || 'N/A'}`, colSpan: 2, styles: { cellPadding: 2, minCellHeight: 20 } }],
                    [{ content: "Partes del equipo de cómputo que se afectaron", colSpan: 2, styles: { fillColor: [240, 240, 240], textColor: 0, fontStyle: 'bold' } }],
                    [{ content: partesAfectadas.join(', ') || 'N/A', colSpan: 2, styles: { cellPadding: 1 } }],
                ],
                theme: 'grid',
                styles: { fontSize: 8, lineWidth: 0.1, lineColor: [100, 100, 100] },
            });
            
            addSectionWithPageCheck("DIAGNOSTICO TECNICO DETALLADO AUXILIAR TI", informe.diagnosticoTecnico || 'N/A');
            addSectionWithPageCheck("ACCIÓN RECOMENDADA", informe.accionRecomendada || 'N/A');
            
            if (informe.fotos && informe.fotos.length > 0) {
                 addSectionWithPageCheck("FOTOS", "");
                 const photoPromises = informe.fotos.map(fetchImageAsBase64);
                 const photoBase64s = await Promise.all(photoPromises);
                 
                 let photoX = margin;
                 const photoSize = (contentWidth - 10) / 3; 

                 for (const base64 of photoBase64s) {
                     if (base64) {
                         if (y + photoSize > pageHeight - footerHeight - margin) {
                             pdf.addPage();
                             y = margin;
                             photoX = margin;
                         }
                         if (photoX + photoSize > pageWidth - margin) {
                             y += photoSize + 5;
                             photoX = margin;
                              if (y + photoSize > pageHeight - footerHeight - margin) {
                                 pdf.addPage();
                                 y = margin;
                             }
                         }
                         pdf.addImage(base64, 'JPEG', photoX, y, photoSize, photoSize);
                         photoX += photoSize + 5;
                     }
                 }
                 y += photoSize + 5;
             }

            const signatureBlockHeight = 45; 
            if (y + signatureBlockHeight > pageHeight - footerHeight - margin) {
              pdf.addPage();
              y = margin;
            }
            
            pdf.text("Entrega:", margin, y);
            pdf.text("Recibe:", pageWidth / 2 + margin / 2, y);
            y += 2;
            
            if (firmaEntregaBase64) pdf.addImage(firmaEntregaBase64, 'PNG', margin, y, 60, 30);
            if (firmaRecibeBase64) pdf.addImage(firmaRecibeBase64, 'PNG', pageWidth / 2 + margin / 2, y, 60, 30);
            
            y += 33;
            pdf.setLineWidth(0.5);
            pdf.line(margin, y, margin + 80, y);
            pdf.line(pageWidth / 2 + margin / 2, pageWidth / 2 + margin / 2 + 80, y);
            y += 5;
            pdf.text(informe.entregaNombre || '', margin, y);
            pdf.text(informe.recibeNombre || '', pageWidth / 2 + margin / 2, y);
            y += 5;
            pdf.text(informe.entregaCargo || '', margin, y);
            pdf.text(informe.recibeCargo || '', pageWidth / 2 + margin / 2, y);

            // Add footer to all pages
            const totalPages = (pdf as any).internal.getNumberOfPages();
            for (let i = 1; i <= totalPages; i++) {
                pdf.setPage(i);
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

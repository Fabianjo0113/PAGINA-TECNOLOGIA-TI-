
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
        // If it's already a data URL, return it directly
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
            const margin = 15;
            const footerHeight = 15;
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            let y = margin;

            // --- Header Images ---
            const [headerImgBase64, pieDePagina] = await Promise.all([
                fetchImageAsBase64("https://i.ibb.co/hRmNq6qD/Imagen4.png"),
                fetchImageAsBase64("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png")
            ]);
            
            const addHeaderAndFooter = (doc: jsPDF) => {
                if (headerImgBase64) {
                    const headerImgProps = doc.getImageProperties(headerImgBase64);
                    const headerAspectRatio = headerImgProps.height / headerImgProps.width;
                    const headerPdfHeight = (pageWidth - margin * 2) * headerAspectRatio;
                    doc.addImage(headerImgBase64, 'PNG', margin, margin, pageWidth - margin * 2, headerPdfHeight);
                }
                if (pieDePagina) {
                    const footerImgProps = doc.getImageProperties(pieDePagina);
                    const footerAspectRatio = footerImgProps.height / footerImgProps.width;
                    const footerPdfHeight = (pageWidth - margin * 2) * footerAspectRatio;
                    doc.addImage(pieDePagina, 'PNG', margin, pageHeight - margin - footerPdfHeight, pageWidth - margin * 2, footerPdfHeight);
                }
            };
            
            addHeaderAndFooter(pdf);
            y += headerImgBase64 ? (pageWidth - margin * 2) * (pdf.getImageProperties(headerImgBase64).height / pdf.getImageProperties(headerImgBase64).width) + 2 : 20;

            // --- Header Table ---
            (pdf as any).autoTable({
                startY: y,
                body: [
                    [{ content: 'SISTEMA DE CALIDAD', rowSpan: 2, styles: { valign: 'middle', fontStyle: 'bold' } }, { content: 'EDICIÓN:' }, { content: 'CÓDIGO:' }],
                    [{ content: 'FORMATO INFORME TÉCNICO DIAGNOSTICO EQUIPO DE CÓMPUTO', styles: { fontStyle: 'bold' } }, { content: 'FECHA: 08-03-2019' }],
                ],
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;

            // --- Main Info Table ---
            (pdf as any).autoTable({
                startY: y,
                body: [
                  [{ content: `Fecha del informe: ${informe.fechaInforme ? format(new Date(informe.fechaInforme), 'PPP', { locale: es }) : ''}`, styles: { halign: 'left' } }, { content: `Ciudad: ${informe.ciudad || ''}` }, { content: `Doc. Identidad: ${informe.documentoIdentidad || ''}` }],
                  [{ content: `Nombre del Trabajador: ${informe.nombreTrabajador || ''}`, colSpan: 2 }, { content: `Cargo del Trabajador: ${informe.cargoTrabajador || ''}` }],
                  [{ content: `Nombre del Auxiliar de Servicios TI: ${informe.nombreAuxiliar || ''}`, colSpan: 2 }, { content: `Oficina de trabajo: ${informe.oficinaTrabajo || ''}` }],
                  [{ content: `Fecha de entrega de equipo: ${informe.fechaEntregaEquipo ? format(new Date(informe.fechaEntregaEquipo), 'PPP', { locale: es }) : ''}`, colSpan: 2 }, { content: `Tiene Acta: SI (${informe.tieneActa === 'si' ? 'X' : ''}) NO (${informe.tieneActa === 'no' ? 'X' : ''})` }],
                  [{ content: `Fecha y hora del evento: ${informe.fechaHoraEvento ? `${format(new Date(informe.fechaHoraEvento), 'PPP', { locale: es })} ${informe.horaEvento || ''}` : ''}`, colSpan: 2 }, { content: `Lugar del evento: ${informe.lugarEvento || ''}` }],
                ],
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;
            
            // --- Eventos & Partes ---
            const eventosSeleccionados = Object.keys(informe.eventos || {}).filter(key => informe.eventos?.[key]).join(', ');
            const partesSeleccionadas = Object.keys(informe.partesAfectadas || {}).filter(key => informe.partesAfectadas?.[key]).join(', ');

            (pdf as any).autoTable({
                startY: y,
                head: [[{ content: "Forma del evento", styles: { fillColor: [220, 220, 220], fontStyle: 'bold' } }]],
                body: [[eventosSeleccionados + (informe.otroEvento ? `, Otro: ${informe.otroEvento}` : '')]],
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 1;
            (pdf as any).autoTable({
                startY: y,
                head: [[{ content: "Descripción detallada de cómo ocurrió el evento", styles: { fillColor: [220, 220, 220], fontStyle: 'bold' } }]],
                body: [[informe.descripcion || '']],
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;
            
            (pdf as any).autoTable({
                startY: y,
                head: [[{ content: "Marque las partes del equipo de cómputo que se afectaron", styles: { fillColor: [220, 220, 220], fontStyle: 'bold' } }]],
                body: [[partesSeleccionadas + (informe.otraParteCual ? `, Otra: ${informe.otraParteCual}` : '')]],
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;

            // --- Diagnostico & Accion ---
            (pdf as any).autoTable({
                startY: y,
                head: [[{ content: "DIAGNOSTICO TECNICO DETALLADO AUXILIAR TI", styles: { fillColor: [220, 220, 220], fontStyle: 'bold' } }]],
                body: [[{ content: informe.diagnosticoTecnico || '', styles: { minCellHeight: 25 } }]],
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;

            // --- PAGE BREAK ---
            if (y > pageHeight - 100) { // Check if space is enough for next section
              pdf.addPage();
              addHeaderAndFooter(pdf);
              y = margin + (headerImgBase64 ? (pageWidth - margin * 2) * (pdf.getImageProperties(headerImgBase64).height / pdf.getImageProperties(headerImgBase64).width) + 2 : 20);
            }

            (pdf as any).autoTable({
                startY: y,
                head: [[{ content: "acción recomendada", styles: { fillColor: [220, 220, 220], fontStyle: 'bold' } }]],
                body: [[{ content: informe.accionRecomendada || '', styles: { minCellHeight: 25 } }]],
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;

            // --- Signatures ---
            const firmaEntregaBase64 = await fetchImageAsBase64(informe.entregaFirma || '');
            const firmaRecibeBase64 = await fetchImageAsBase64(informe.recibeFirma || '');
            
            (pdf as any).autoTable({
                startY: y,
                body: [
                    [
                        { content: 'Entrega:', styles: { fontStyle: 'bold' } },
                        { content: 'Recibe:', styles: { fontStyle: 'bold' } }
                    ],
                    [
                        { content: firmaEntregaBase64 ? { image: firmaEntregaBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25 } },
                        { content: firmaRecibeBase64 ? { image: firmaRecibeBase64, width: 60, height: 20 } : '', styles: { minCellHeight: 25 } }
                    ],
                    [
                        { content: `${informe.entregaNombre || ''}\n${informe.entregaCargo || ''}` },
                        { content: `${informe.recibeNombre || ''}\n${informe.recibeCargo || ''}` }
                    ]
                ],
                theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }
            });
             y = (pdf as any).lastAutoTable.finalY + 5;
            
            // --- Photos Section ---
            if (informe.fotos && informe.fotos.length > 0) {
                 pdf.setFontSize(10).setFont(undefined, 'bold');
                 pdf.text("FOTOS ANEXAS", margin, y);
                 y += 7;

                 const photoPromises = informe.fotos.map(fetchImageAsBase64);
                 const photoBase64s = await Promise.all(photoPromises);
                 
                 let photoX = margin;
                 const photoWidth = (pageWidth - (margin * 2) - 10) / 3;
                 const photoHeight = photoWidth * 0.75;

                 for (const base64 of photoBase64s) {
                     if (base64) {
                         if (y + photoHeight > pageHeight - margin - footerHeight) {
                             pdf.addPage();
                             addHeaderAndFooter(pdf);
                             y = margin + (headerImgBase64 ? (pageWidth - margin * 2) * (pdf.getImageProperties(headerImgBase64).height / pdf.getImageProperties(headerImgBase64).width) + 2 : 20);
                             photoX = margin;
                         }
                         if (photoX + photoWidth > pageWidth - margin) {
                             y += photoHeight + 5;
                             photoX = margin;
                              if (y + photoHeight > pageHeight - margin - footerHeight) {
                                 pdf.addPage();
                                 addHeaderAndFooter(pdf);
                                 y = margin + (headerImgBase64 ? (pageWidth - margin * 2) * (pdf.getImageProperties(headerImgBase64).height / pdf.getImageProperties(headerImgBase64).width) + 2 : 20);
                             }
                         }
                         pdf.addImage(base64, 'PNG', photoX, y, photoWidth, photoHeight);
                         photoX += photoWidth + 5;
                     }
                 }
            }
            
            const safeConsecutivo = informe.consecutivo ? informe.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : 'informe_tecnico';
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

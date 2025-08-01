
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
        
        // Use a CORS proxy for external URLs.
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
            const margin = 15;
            const footerHeight = 15;
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            let y = margin;
            
            const addText = (text: string, x: number, yPos: number, options = {}) => {
                pdf.text(text, x, yPos, options);
            };

            const addWrappedText = (text: string, x: number, yPos: number, maxWidth: number, lineHeight: number) => {
                const lines = pdf.splitTextToSize(text, maxWidth);
                pdf.text(lines, x, yPos);
                return yPos + (lines.length * lineHeight);
            };
            
            // --- Content Placement ---
            pdf.setFontSize(8);

            // Row 1
            addText(informe.fechaInforme ? format(new Date(informe.fechaInforme), 'dd/MM/yyyy') : '', 60, 48);
            addText(informe.ciudad || '', 110, 48);
            addText(informe.documentoIdentidad || '', 170, 48);

            // Row 2
            addText(informe.nombreTrabajador || '', 60, 56);
            addText(informe.cargoTrabajador || '', 140, 56);
            
            // Row 3
            addText(informe.nombreAuxiliar || '', 80, 64);
            addText(informe.oficinaTrabajo || '', 155, 64);
            
            // Row 4
            addText(informe.fechaEntregaEquipo ? format(new Date(informe.fechaEntregaEquipo), 'dd/MM/yyyy') : '', 60, 71);
            if (informe.tieneActa === 'si') addText('X', 142, 71);
            if (informe.tieneActa === 'no') addText('X', 154, 71);

            // Row 5
            const fechaHoraEventoStr = informe.fechaHoraEvento ? `${format(new Date(informe.fechaHoraEvento), 'dd/MM/yyyy')} ${informe.horaEvento || ''}` : '';
            addText(fechaHoraEventoStr, 78, 81);
            addText(informe.lugarEvento || '', 140, 81);
            
            // Eventos
            const eventosY = 98;
            const eventosMapping = {
                "Caída del trabajador": { x: 49, y: eventosY },
                "Caída de objetos sobre el equipo de computo": { x: 49, y: eventosY + 5 },
                "Pisadas, choques o golpes al equipo de cómputo": { x: 49, y: eventosY + 10 },
                "Atrapamientos del equipo de cómputo": { x: 133, y: eventosY },
                "Sobreesfuerzo sobre las partes del equipo de cómputo": { x: 133, y: eventosY + 5 },
                "Exposición o contacto del equipo de cómputo con temperatura extrema": { x: 133, y: eventosY + 10 },
                "Exposición o contacto del equipo de cómputo con la electricidad": { x: 49, y: eventosY + 15 },
                "Exposición o contacto del equipo de cómputo con líquidos o salpicaduras": { x: 133, y: eventosY + 15 },
            };
            Object.entries(informe.eventos || {}).forEach(([key, value]) => {
                if (value && eventosMapping[key as keyof typeof eventosMapping]) {
                    const { x, y } = eventosMapping[key as keyof typeof eventosMapping];
                    addText('X', x, y);
                }
            });
            if (informe.otroEvento) {
                addText('X', 49, eventosY + 20);
                addText(informe.otroEvento, 60, eventosY + 20);
            }

            // Descripcion evento
            addWrappedText(informe.descripcion || '', 20, 128, 180, 4);

            // Partes Afectadas
            const partesY = 153;
            const partesMapping = {
                "Pantalla": { x: 49, y: partesY },
                "Teclado": { x: 49, y: partesY + 5 },
                "Mouse": { x: 49, y: partesY + 10 },
                "Motherboard": { x: 104, y: partesY },
                "Procesador": { x: 104, y: partesY + 5 },
                "Puertos USB": { x: 104, y: partesY + 10 },
                "Fuente de poder": { x: 153, y: partesY },
                "Memoria interna (RAM)": { x: 153, y: partesY + 5 },
                "Disco duro Interno": { x: 153, y: partesY + 10 },
                "Unidad de DVD": { x: 49, y: partesY + 15 },
            };
            Object.entries(informe.partesAfectadas || {}).forEach(([key, value]) => {
                if (value && partesMapping[key as keyof typeof partesMapping]) {
                    const { x, y } = partesMapping[key as keyof typeof partesMapping];
                    addText('X', x, y);
                }
            });
            if (informe.otraParteCual) {
                addText('X', 104, partesY + 15);
                addText(informe.otraParteCual, 120, partesY + 15);
            }
            
            addWrappedText(informe.diagnosticoTecnico || '', 20, 185, 180, 4);
            addWrappedText(informe.accionRecomendada || '', 20, 215, 180, 4);

            // --- Signatures ---
            const firmaEntregaBase64 = await fetchImageAsBase64(informe.entregaFirma || '');
            const firmaRecibeBase64 = await fetchImageAsBase64(informe.recibeFirma || '');
            
            if (firmaEntregaBase64) pdf.addImage(firmaEntregaBase64, 'PNG', 35, 295, 60, 20);
            if (firmaRecibeBase64) pdf.addImage(firmaRecibeBase64, 'PNG', 125, 295, 60, 20);
            
            addText(informe.entregaNombre || '', 35, 320);
            addText(informe.entregaCargo || '', 35, 325);
            addText(informe.recibeNombre || '', 125, 320);
            addText(informe.recibeCargo || '', 125, 325);
            
            // --- Fotos Page ---
            if (informe.fotos && informe.fotos.length > 0) {
                 pdf.addPage();
                 y = margin;
                 pdf.setFontSize(12).setFont(undefined, 'bold');
                 pdf.text("FOTOS ANEXAS", pageWidth / 2, y, { align: 'center' });
                 y += 10;

                 const photoPromises = informe.fotos.map(fetchImageAsBase64);
                 const photoBase64s = await Promise.all(photoPromises);
                 
                 let photoX = margin;
                 const photoWidth = (contentWidth - 10) / 3;
                 const photoHeight = photoWidth * 0.75; // 4:3 aspect ratio

                 for (const base64 of photoBase64s) {
                     if (base64) {
                         if (y + photoHeight > pageHeight - margin) {
                             pdf.addPage();
                             y = margin;
                             photoX = margin;
                         }
                         if (photoX + photoWidth > pageWidth - margin) {
                             y += photoHeight + 5;
                             photoX = margin;
                              if (y + photoHeight > pageHeight - margin) {
                                 pdf.addPage();
                                 y = margin;
                             }
                         }
                         pdf.addImage(base64, 'JPEG', photoX, y, photoWidth, photoHeight);
                         photoX += photoWidth + 5;
                     }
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


"use client";

import { useState } from 'react';
import type { ViaticosData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Printer, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { saveAs } from 'file-saver';

interface DynamicViaticosPDFDownloaderProps {
  viatico: ViaticosData & { id: string };
}

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url || !url.startsWith('data:image')) return null;
    try {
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
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
};

const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return '$ 0';
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(value);
};


export default function DynamicViaticosPDFDownloader({ viatico }: DynamicViaticosPDFDownloaderProps) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando PDF...', description: 'Por favor, espera.' });
        
        try {
            const pdf = new jsPDF('p', 'mm', 'letter') as jsPDFWithAutoTable;
            const margin = 15;
            const pageWidth = pdf.internal.pageSize.getWidth();
            let y = margin + 25; // Initial y position after header

            // Header Images
            const [headerImgBase64, pieDePagina, firmaSolicitanteBase64, firmaAutorizaBase64, supersaludLogoBase64] = await Promise.all([
                fetchImageAsBase64("https://i.ibb.co/gMPKRrc7/ECABEZADO-TABLA-DE-VIATICOS.png"),
                fetchImageAsBase64("https://i.ibb.co/3yZHWdwP/PIE-DE-PAGINA-VIATICOS.png"),
                fetchImageAsBase64(viatico.firmaSolicitanteFirma || ''),
                fetchImageAsBase64(viatico.firmaAutorizaFirma || ''),
                fetchImageAsBase64("https://i.ibb.co/1fjd4ccX/logo-supersalud.png"),
            ]);
            
            const addHeaderAndFooter = (doc: jsPDF) => {
                if (headerImgBase64) {
                    const imgProps = doc.getImageProperties(headerImgBase64);
                    const imgWidth = pageWidth;
                    const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                    doc.addImage(headerImgBase64, 'PNG', 0, 0, imgWidth, imgHeight);
                    doc.setFontSize(14).setFont(undefined, 'bold');
                    doc.setTextColor(0, 0, 0); // Set text to black
                    doc.text("FORMATO DE TRANSPORTES Y VIATICOS", 15, (imgHeight / 2) + 5);
                }
                if (pieDePagina) {
                    const footerProps = doc.getImageProperties(pieDePagina);
                    const footerWidth = pageWidth;
                    const footerHeight = (footerProps.height * footerWidth) / footerProps.width;
                    doc.addImage(pieDePagina, 'PNG', 0, doc.internal.pageSize.getHeight() - footerHeight, footerWidth, footerHeight);
                }
            };
            
            addHeaderAndFooter(pdf);
            
            if (viatico.consecutivo) {
              pdf.setFontSize(12);
              pdf.setTextColor(255, 0, 0);
              pdf.text(viatico.consecutivo, pageWidth - margin, 35, { align: 'right' });
            }

            const headerTableBody = [
              [{ content: 'REGIONAL:', styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.regional || '', colSpan: 1 }, { content: `CIUDAD/MUNICIPIO:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.ciudadMunicipio || '', colSpan: 1}, { content: `FECHA:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.fecha ? format(new Date(viatico.fecha), 'dd/MM/yyyy') : '' }],
              [{ content: `Nombre del trabajador:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.nombreTrabajador || '', colSpan: 5 }],
              [{ content: `Documento de identidad:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.documentoIdentidad || '', colSpan: 5 }],
              [{ content: `Cargo:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.cargo || '', colSpan: 5 }],
              [{ content: `Dependencia/área:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.dependencia || '', colSpan: 5 }],
              [{ content: `Nombre superior inmediato:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.nombreSuperior || '', colSpan: 5 }],
              [{ content: `Descripción:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6', valign: 'middle' } }, { content: viatico.descripcion || '', colSpan: 5, styles: { minCellHeight: 20, valign: 'top' } }],
            ];

            pdf.autoTable({
                startY: y,
                body: headerTableBody,
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0, 0, 0], textColor: [0, 0, 0] },
                margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;
            
            const items = viatico.items || [];
            const itineraryBody = items.map(item => {
                const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                return [
                    item.fechaSalida ? format(new Date(item.fechaSalida), 'P', { locale: es }) : '',
                    item.fechaRetorno ? format(new Date(item.fechaRetorno), 'P', { locale: es }) : '',
                    item.origen, item.destino,
                    formatCurrency(item.transporteIntermunicipal), formatCurrency(item.transporteUrbano),
                    formatCurrency(item.viaticoPernoctado), formatCurrency(item.viaticosSinPernotar),
                    formatCurrency(item.alimentacion), formatCurrency(rowTotal),
                ];
            });
            const totals = items.reduce((acc, item) => ({
                transporteIntermunicipal: acc.transporteIntermunicipal + (Number(item.transporteIntermunicipal) || 0),
                transporteUrbano: acc.transporteUrbano + (Number(item.transporteUrbano) || 0),
                viaticoPernoctado: acc.viaticoPernoctado + (Number(item.viaticoPernoctado) || 0),
                viaticosSinPernotar: acc.viaticosSinPernotar + (Number(item.viaticosSinPernotar) || 0),
                alimentacion: acc.alimentacion + (Number(item.alimentacion) || 0),
                total: acc.total + ((Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0))
            }), { transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0, total: 0 });

            pdf.autoTable({
                startY: y,
                head: [['Fecha de salida', 'Fecha de retorno', 'Origen', 'Destino', 'T. Inter.', 'T. Urbano', 'V. Pern.', 'V. s/Per.', 'Alim.', 'Total']],
                body: itineraryBody,
                foot: [[{ content: 'Total', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } }, formatCurrency(totals.transporteIntermunicipal), formatCurrency(totals.transporteUrbano), formatCurrency(totals.viaticoPernoctado), formatCurrency(totals.viaticosSinPernotar), formatCurrency(totals.alimentacion), { content: formatCurrency(totals.total), styles: { fontStyle: 'bold' } }]],
                theme: 'grid',
                headStyles: { fontStyle: 'bold', fontSize: 6, halign: 'center', fillColor: '#f3f4f6', textColor: 0 },
                styles: { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center', textColor: [0, 0, 0] },
                columnStyles: { 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'right' } },
                margin: { left: margin, right: margin }
            });
            
            // Finalization and save
            const safeConsecutivo = viatico.consecutivo ? viatico.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : 'viatico';
            const blob = pdf.output('blob');
            saveAs(blob, `viatico-${safeConsecutivo}.pdf`);
            toast({ title: "PDF Generado", description: "El viático se ha descargado." });

        } catch (error) {
            console.error("Error generating PDF:", error);
            toast({ title: "Error", description: "No se pudo generar el PDF.", variant: "destructive" });
        } finally {
            setIsDownloading(false);
        }
    };
    
    return (
        <Button onClick={handleDownload} disabled={isDownloading} variant="outline" className="text-primary-foreground border-primary-foreground/50 hover:bg-primary-foreground/10 hover:text-primary-foreground">
            {isDownloading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
                </>
            ) : (
                <>
                    <Printer className="mr-2 h-4 w-4" /> Imprimir/Descargar
                </>
            )}
        </Button>
    );
}


    
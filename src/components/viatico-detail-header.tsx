
"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, ArrowLeft, Loader2, Printer } from 'lucide-react';
import type { ViaticosData } from '@/lib/schema';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Packer } from 'docx';
import { saveAs } from 'file-saver';

interface ViaticoDetailHeaderProps {
  viatico: ViaticosData & { id: string };
  onActionSuccess?: () => void;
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

const formatCurrencyForPdf = (value: number | undefined | null) => {
    if (value === undefined || value === null) return '$ 0';
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 }).format(value);
};


export function ViaticoDetailHeader({ viatico, onActionSuccess }: ViaticoDetailHeaderProps) {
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
        let y = 0; 

        // --- Header Images ---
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
                doc.setTextColor(0, 0, 0); // Black color for the title
                doc.text("FORMATO DE TRANSPORTES Y VIATICOS", 15, (imgHeight / 2) + 5);
                doc.setTextColor(0, 0, 0); // Reset color
            }
             if (pieDePagina) {
                const footerProps = doc.getImageProperties(pieDePagina);
                const footerWidth = pageWidth;
                const footerHeight = (footerProps.height * footerWidth) / footerProps.width;
                doc.addImage(pieDePagina, 'PNG', 0, doc.internal.pageSize.getHeight() - footerHeight, footerWidth, footerHeight);
            }
            if (supersaludLogoBase64) {
                const logoProps = doc.getImageProperties(supersaludLogoBase64);
                const logoWidth = 30;
                const logoHeight = (logoProps.height * logoWidth) / logoProps.width;
                doc.addImage(supersaludLogoBase64, 'PNG', pageWidth - margin - logoWidth, 10, logoWidth, logoHeight);
            }
        };

        addHeaderAndFooter(pdf);
        const headerHeight = headerImgBase64 ? (pageWidth * pdf.getImageProperties(headerImgBase64).height / pdf.getImageProperties(headerImgBase64).width) : 35;
        y = headerHeight - 8;

        // --- Consecutivo ---
        if (viatico.consecutivo) {
          pdf.setFontSize(12);
          pdf.setTextColor(255, 0, 0);
          pdf.text(viatico.consecutivo, 15, headerHeight + 10);
          pdf.setTextColor(0, 0, 0); // Reset color
        }
        
        y = headerHeight + 15;

        // --- Main Info Table ---
        const headerTableBody = [
          [{ content: 'REGIONAL:', styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.regional || '', colSpan: 1 }, { content: `CIUDAD/MUNICIPIO:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.ciudadMunicipio || '', colSpan: 1}, { content: `FECHA:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.fecha ? format(new Date(viatico.fecha), 'dd/MM/yyyy') : '' }],
          [{ content: `Nombre del trabajador:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.nombreTrabajador || '', colSpan: 5 }],
          [{ content: `Documento de identidad:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.documentoIdentidad || '', colSpan: 5 }],
          [{ content: `Cargo:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.cargo || '', colSpan: 5 }],
          [{ content: `Dependencia/área:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.dependencia || '', colSpan: 5 }],
          [{ content: `Nombre superior inmediato:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6' } }, { content: viatico.nombreSuperior || '', colSpan: 5 }],
          [{ content: `Descripción:`, styles: { fontStyle: 'bold', fillColor: '#f3f4f6', valign: 'middle' } }, { content: viatico.descripcion || '', colSpan: 5, styles: { minCellHeight: 20, valign: 'top' } }],
        ];

        (pdf as any).autoTable({
            startY: y,
            body: headerTableBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY + 5;
        
        const items = viatico.items || [];
        const itineraryBody = items.map(item => {
            const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
            return [
                item.fechaSalida ? format(new Date(item.fechaSalida), 'P', { locale: es }) : '',
                item.fechaRetorno ? format(new Date(item.fechaRetorno), 'P', { locale: es }) : '',
                item.origen,
                item.destino,
                formatCurrencyForPdf(item.transporteIntermunicipal),
                formatCurrencyForPdf(item.transporteUrbano),
                formatCurrencyForPdf(item.viaticoPernoctado),
                formatCurrencyForPdf(item.viaticosSinPernotar),
                formatCurrencyForPdf(item.alimentacion),
                formatCurrencyForPdf(rowTotal),
            ];
        });

        const totals = items.reduce((acc, item) => {
            acc.transporteIntermunicipal += Number(item.transporteIntermunicipal) || 0;
            acc.transporteUrbano += Number(item.transporteUrbano) || 0;
            acc.viaticoPernoctado += Number(item.viaticoPernoctado) || 0;
            acc.viaticosSinPernotar += Number(item.viaticosSinPernotar) || 0;
            acc.alimentacion += Number(item.alimentacion) || 0;
            acc.total += (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
            return acc;
        }, { transporteIntermunicipal: 0, transporteUrbano: 0, viaticoPernoctado: 0, viaticosSinPernotar: 0, alimentacion: 0, total: 0 });

        const footerRow = [
            { content: 'Total', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } },
            formatCurrencyForPdf(totals.transporteIntermunicipal),
            formatCurrencyForPdf(totals.transporteUrbano),
            formatCurrencyForPdf(totals.viaticoPernoctado),
            formatCurrencyForPdf(totals.viaticosSinPernotar),
            formatCurrencyForPdf(totals.alimentacion),
            { content: formatCurrencyForPdf(totals.total), styles: { fontStyle: 'bold' } },
        ];

        (pdf as any).autoTable({
            startY: y,
            head: [['Fecha de salida', 'Fecha de retorno', 'Origen', 'Destino', 'T. Intermunicipal', 'T. Urbano', 'V. Pernoctado', 'V. sin Pernotar', 'Alimentación', 'Total']],
            body: [...itineraryBody, footerRow],
            theme: 'grid',
            headStyles: { fontStyle: 'bold', fontSize: 6, halign: 'center', fillColor: '#f3f4f6', textColor: 0, lineWidth: 0.1, lineColor: 0, cellPadding: 1 },
            styles: { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            columnStyles: {
                4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' },
                7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'right' }
            },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY;

        (pdf as any).autoTable({
            startY: y,
            body: [[{ content: 'Valor en letras:', styles: { fontStyle: 'bold', cellWidth: 30 } }, { content: viatico.valorEnLetras || '', colSpan: 9 }]],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        y = (pdf as any).lastAutoTable.finalY + 5;
        
        const signatureY = y + 25; 

        if (signatureY > pageHeight - footerHeight - margin) {
            pdf.addPage();
            y = headerHeight + 5;
        }

        (pdf as any).autoTable({
            startY: y,
            body: [
                [
                    { content: '', styles: { minCellHeight: 25, halign: 'center' } },
                    { content: '', styles: { minCellHeight: 25, halign: 'center' } }
                ],
                [
                    { content: `${viatico.firmaSolicitanteNombre || ''}\nFirma Solicitante`, styles: { halign: 'center', valign: 'top' } },
                    { content: `${viatico.firmaAutorizaNombre || ''}\nFirma de quien autoriza`, styles: { halign: 'center', valign: 'top' } }
                ]
            ],
            theme: 'grid', styles: { fontSize: 8, lineWidth: 0.1, lineColor: 0, cellPadding: 2 },
            margin: { left: margin, right: margin },
            didDrawCell: (data: any) => {
              if (data.row.index === 0 && data.column.index === 0 && firmaSolicitanteBase64) {
                try {
                    const imgProps = pdf.getImageProperties(firmaSolicitanteBase64);
                    const imgHeight = 20;
                    const imgWidth = (imgProps.width * imgHeight) / imgProps.height;
                    const x = data.cell.x + (data.cell.width - imgWidth) / 2;
                    const ypos = data.cell.y + (data.cell.height - imgHeight) / 2 - 5;
                    pdf.addImage(firmaSolicitanteBase64, 'PNG', x, ypos, imgWidth, imgHeight);
                } catch(e) { console.error("Error adding solicitante signature", e); }
              }
              if (data.row.index === 0 && data.column.index === 1 && firmaAutorizaBase64) {
                try {
                    const imgProps = pdf.getImageProperties(firmaAutorizaBase64);
                    const imgHeight = 20;
                    const imgWidth = (imgProps.width * imgHeight) / imgProps.height;
                    const x = data.cell.x + (data.cell.width - imgWidth) / 2;
                    const ypos = data.cell.y + (data.cell.height - imgHeight) / 2 - 5;
                    pdf.addImage(firmaAutorizaBase64, 'PNG', x, ypos, imgWidth, imgHeight);
                } catch(e) { console.error("Error adding autoriza signature", e); }
              }
            }
        });
        
        const pageCount = (pdf as any).internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            pdf.setPage(i);
            addHeaderAndFooter(pdf);
        }
            
        const safeConsecutivo = viatico.consecutivo ? viatico.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : 'viatico';
        const blob = pdf.output('blob');
        saveAs(blob, `viatico-${safeConsecutivo}.pdf`);
        toast({ title: "PDF Generado", description: "El viático se ha descargado." });

    } catch (error) {
        console.error("Error generating PDF:", error);
        toast({ title: "Error", description: "No se pudo generar el PDF. " + (error instanceof Error ? error.message : ''), variant: "destructive" });
    } finally {
        setIsDownloading(false);
    }
  };


  return (
    <>
      <div className="flex justify-between items-center mb-6 print-hide">
        <Button asChild variant="outline">
          <Link href="/financiera/viaticos/historial">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
          </Link>
        </Button>
        <Button onClick={handlePrint} disabled={isDownloading}>
            {isDownloading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando PDF...
                </>
            ) : (
                <>
                    <Printer className="mr-2 h-4 w-4" /> Imprimir
                </>
            )}
        </Button>
      </div>
      <Card className="print-hide">
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <CardTitle>Solicitud de Viático #{viatico.consecutivo}</CardTitle>
              <CardDescription>
                Solicitado por: {viatico.nombreTrabajador}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
           <ViaticoStatusActions viaticoId={viatico.id} currentStatus={viatico.status || 'Pendiente'} onActionSuccess={onActionSuccess} />
        </CardContent>
      </Card>
    </>
  );
}

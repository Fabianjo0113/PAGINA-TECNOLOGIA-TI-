

"use client";

import { useState } from 'react';
import type { ViaticosData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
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
    if (!url) return null;
    try {
        if (url.startsWith('data:image/png;base64,')) {
            const base64Data = url.split(',')[1];
            if (!base64Data || base64Data.length < 100) { 
                return null;
            }
        }
        
        let finalUrl = url;
        if (!url.startsWith('data:') && !url.startsWith('blob:')) {
            finalUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        }

        const response = await fetch(finalUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image: ${response.statusText} for URL: ${url}`);
            return null;
        }
        const blob = await response.blob();
        
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                if (result.startsWith('data:image/png')) {
                    const img = new Image();
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        canvas.width = img.width;
                        canvas.height = img.height;
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                            ctx.fillStyle = 'white';
                            ctx.fillRect(0, 0, canvas.width, canvas.height);
                            ctx.drawImage(img, 0, 0);
                            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                            const data = imageData.data;
                            for (let i = 0; i < data.length; i += 4) {
                                if (data[i] > 240 && data[i + 1] > 240 && data[i + 2] > 240) {
                                    data[i + 3] = 0; 
                                }
                            }
                            ctx.putImageData(imageData, 0, 0);
                            resolve(canvas.toDataURL('image/png'));
                        } else {
                            resolve(result); 
                        }
                    };
                    img.onerror = () => resolve(result); 
                    img.src = result;
                } else {
                    resolve(result); 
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
            const pdf = new jsPDF('l', 'mm', 'letter') as jsPDFWithAutoTable;
            const margin = 15;
            const footerHeight = 15;
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            let y = margin; 

            // Header Images
            const [headerImgBase64, pieDePagina, firmaSolicitanteBase64, firmaAutorizaBase64, supersaludLogoBase64] = await Promise.all([
                fetchImageAsBase64("https://i.ibb.co/gMPKRrc7/ECABEZADO-TABLA-DE-VIATICOS.png"),
                fetchImageAsBase64("https://i.ibb.co/3yZHWdwP/PIE-DE-PAGINA-VIATICOS.png"),
                fetchImageAsBase64(viatico.firmaSolicitanteFirma || ''),
                fetchImageAsBase64(viatico.firmaAutorizaFirma || ''),
                fetchImageAsBase64("https://i.ibb.co/1fjd4ccX/logo-supersalud.png"),
            ]);
            
             const addHeaderAndFooter = (doc: jsPDFWithAutoTable) => {
                let headerEndPos = 0;
                if (headerImgBase64) {
                    const imgProps = doc.getImageProperties(headerImgBase64);
                    const imgWidth = pageWidth;
                    const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                    headerEndPos = imgHeight;
                    doc.addImage(headerImgBase64, 'PNG', 0, 0, imgWidth, imgHeight);
                }
                
                y = headerEndPos + 5; 

                if (supersaludLogoBase64) {
                    const logoHeight = 50; 
                    const logoProps = doc.getImageProperties(supersaludLogoBase64);
                    const logoWidth = (logoProps.width * logoHeight) / logoProps.height;
                    const xPosRight = pageWidth - margin - logoWidth + 10;
                    const yPos = (pageHeight / 2) - (logoHeight / 2);
                    doc.addImage(supersaludLogoBase64, 'PNG', xPosRight, yPos, logoWidth, logoHeight, undefined, 'SLOW');
                }
                
                if (pieDePagina) {
                    const footerProps = doc.getImageProperties(pieDePagina);
                    const footerWidth = pageWidth;
                    const footerHeight = (footerProps.height * footerWidth) / footerProps.width;
                    doc.addImage(pieDePagina, 'PNG', 0, doc.internal.pageSize.getHeight() - footerHeight, footerWidth, footerHeight);
                }
            };
            
            addHeaderAndFooter(pdf);
            
            pdf.setFontSize(14).setFont(undefined, 'bold');
            pdf.setTextColor(0, 0, 0); 
            pdf.text("FORMATO DE TRANSPORTES Y VIATICOS", margin, 25);
            
            let currentY = 28;

            if (viatico.status) {
              pdf.setFontSize(9);
              pdf.setTextColor(0, 0, 0);
              pdf.setFont(undefined, 'normal');
              pdf.text(`Estado: ${viatico.status}`, margin, currentY);
              currentY += 4;
            }

            if (viatico.consecutivo) {
              pdf.setFontSize(12);
              pdf.setTextColor(255, 0, 0);
              pdf.setFont(undefined, 'bold');
              pdf.text(viatico.consecutivo, margin, currentY);
              currentY += 2;
            }
            
            const headerTableBody = [
              [{ content: 'REGIONAL:', styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: viatico.regional || '', styles: { halign: 'center' } }, { content: `CIUDAD/MUNICIPIO:`, styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: viatico.ciudadMunicipio || '', styles: { halign: 'center' } }, { content: `FECHA:`, styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: viatico.fecha ? format(new Date(viatico.fecha as string), 'dd/MM/yyyy') : '', styles: { halign: 'center' } }],
              [{ content: `Nombre del trabajador:`, styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: viatico.nombreTrabajador || '', colSpan: 5, styles: { halign: 'center' } }],
              [{ content: `Documento de identidad:`, styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: viatico.documentoIdentidad || '', colSpan: 5, styles: { halign: 'center' } }],
              [{ content: `Cargo:`, styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: viatico.cargo || '', colSpan: 5, styles: { halign: 'center' } }],
              [{ content: `Dependencia/área:`, styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: viatico.dependencia || '', colSpan: 5, styles: { halign: 'center' } }],
              [{ content: `Nombre superior inmediato:`, styles: { fontStyle: 'bold', fillColor: [230, 230, 230] } }, { content: viatico.nombreSuperior || '', colSpan: 5, styles: { halign: 'center' } }],
              [{ content: `Descripción:`, styles: { fontStyle: 'bold', valign: 'top', fillColor: [230, 230, 230] } }, { content: viatico.descripcion || '', colSpan: 5 }],
            ];

            pdf.autoTable({
                startY: currentY,
                body: headerTableBody,
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0, 0, 0], fillColor: false },
                columnStyles: {
                    0: { cellWidth: 40 },
                    1: { cellWidth: 'auto' },
                    2: { cellWidth: 35 },
                    3: { cellWidth: 'auto' },
                    4: { cellWidth: 20 },
                    5: { cellWidth: 'auto' },
                },
                margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 5;
            
            const items = viatico.items || [];
            const itineraryBody = items.map(item => {
                const rowTotal = (Number(item.transporteIntermunicipal) || 0) + (Number(item.transporteUrbano) || 0) + (Number(item.viaticoPernoctado) || 0) + (Number(item.viaticosSinPernotar) || 0) + (Number(item.alimentacion) || 0);
                return [
                    item.fechaSalida ? format(new Date(item.fechaSalida as string), 'P', { locale: es }) : '',
                    item.fechaRetorno ? format(new Date(item.fechaRetorno as string), 'P', { locale: es }) : '',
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
                foot: [[
                    { content: 'Total', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold', fillColor: [230, 230, 230] } },
                    formatCurrency(totals.transporteIntermunicipal),
                    formatCurrency(totals.transporteUrbano),
                    formatCurrency(totals.viaticoPernoctado),
                    formatCurrency(totals.viaticosSinPernotar),
                    formatCurrency(totals.alimentacion),
                    { content: formatCurrency(totals.total), styles: { fontStyle: 'bold' } }
                ]],
                theme: 'grid',
                headStyles: { fontStyle: 'bold', fontSize: 6, halign: 'center', fillColor: [230, 230, 230], textColor: 0 },
                styles: { fontSize: 7, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center', textColor: [0, 0, 0], fillColor: false },
                columnStyles: { 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right' }, 7: { halign: 'right' }, 8: { halign: 'right' }, 9: { halign: 'right' } },
                margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 2;
            
            // Valor en letras
            (pdf as any).autoTable({
                startY: y,
                body: [[{ content: 'Valor en letras:', styles: { fontStyle: 'bold', cellWidth: 30, fillColor: [230, 230, 230] } }, { content: viatico.valorEnLetras || '', colSpan: 9 }]],
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 2, lineWidth: 0.1, lineColor: 0, fillColor: false },
                margin: { left: margin, right: margin }
            });
            y = (pdf as any).lastAutoTable.finalY + 2;
            
            // Signatures
            (pdf as any).autoTable({
                startY: y, 
                body: [
                    [
                        { content: '', styles: { minCellHeight: 20, halign: 'center' } },
                        { content: '', styles: { minCellHeight: 20, halign: 'center' } }
                    ],
                    [
                        { content: `${viatico.firmaSolicitanteNombre || ''}\nFirma Solicitante`, styles: { halign: 'center', valign: 'top' } },
                        { content: `${viatico.firmaAutorizaNombre || ''}\nFirma de quien autoriza`, styles: { halign: 'center', valign: 'top' } }
                    ]
                ],
                theme: 'grid', styles: { fontSize: 8, lineWidth: 0.1, lineColor: 0, cellPadding: 2, fillColor: false },
                margin: { left: margin, right: margin },
                didDrawCell: (data: any) => {
                  if (data.row.index === 0 && data.column.index === 0 && firmaSolicitanteBase64) {
                    try {
                        const imgProps = pdf.getImageProperties(firmaSolicitanteBase64);
                        const imgHeight = 15;
                        const imgWidth = (imgProps.width * imgHeight) / imgProps.height;
                        const x = data.cell.x + (data.cell.width - imgWidth) / 2;
                        const ypos = data.cell.y + (data.cell.height - imgHeight) / 2 + 3;
                        pdf.addImage(firmaSolicitanteBase64, 'PNG', x, ypos, imgWidth, imgHeight);
                    } catch(e) { console.error("Error adding solicitante signature", e); }
                  }
                  if (data.row.index === 0 && data.column.index === 1 && firmaAutorizaBase64) {
                    try {
                        const imgProps = pdf.getImageProperties(firmaAutorizaBase64);
                        const imgHeight = 15;
                        const imgWidth = (imgProps.width * imgHeight) / imgProps.height;
                        const x = data.cell.x + (data.cell.width - imgWidth) / 2;
                        const ypos = data.cell.y + (data.cell.height - imgHeight) / 2 + 3;
                        pdf.addImage(firmaAutorizaBase64, 'PNG', x, ypos, imgWidth, imgHeight);
                    } catch(e) { console.error("Error adding autoriza signature", e); }
                  }
                }
            });


            // Finalization and save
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
        <Button onClick={handleDownload} disabled={isDownloading} variant="outline">
            {isDownloading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
                </>
            ) : (
                <>
                    <Download className="mr-2 h-4 w-4" />
                    Descargar PDF
                </>
            )}
        </Button>
    );
}

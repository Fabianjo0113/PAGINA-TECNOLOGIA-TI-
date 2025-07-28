
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, ImageRun, Header, Footer, SectionType, convertInchesToTwip, VerticalAlign } from 'docx';
import { saveAs } from 'file-saver';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey } from '@/lib/schema';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { es } from 'date-fns/locale';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

async function fetchImageAsBuffer(url: string): Promise<Buffer | null> {
    if (!url) return null;
    
    // If it's a data URL, process it directly
    if (url.startsWith('data:')) {
        try {
            const base64 = url.split(',')[1];
            if (!base64) return null;
            const binaryStr = atob(base64);
            const len = binaryStr.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = binaryStr.charCodeAt(i);
            }
            return Buffer.from(bytes);
        } catch (e) {
            console.error("Failed to decode base64 string:", e);
            return null;
        }
    }
    
    // For external URLs, use a server-side proxy to bypass CORS issues
    try {
        const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image via proxy: ${response.status} ${response.statusText}`);
            const errorBody = await response.text();
            console.error("Proxy error body:", errorBody);
            return null;
        }
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
    } catch (error) {
        console.error("Error fetching image via proxy:", error);
        return null;
    }
}


export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const generateDocx = async (actaData: ActaData & { id: string }) => {
    try {
        const [
          headerImageBuffer,
          firmaRecibiBuffer, 
          firmaEntregaBuffer, 
          pieDePaginaBuffer
        ] = await Promise.all([
            fetchImageAsBuffer("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
            fetchImageAsBuffer(actaData.firmaRecibiFirma || ''),
            fetchImageAsBuffer(actaData.firmaEntregaFirma || ''),
            fetchImageAsBuffer("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
        ]);

        if (!headerImageBuffer) {
            throw new Error("Could not load header image.");
        }

        const createCheckCell = (checked?: boolean) => new TableCell({
            children: [new Paragraph({ text: checked ? "X" : "", alignment: AlignmentType.CENTER })],
            borders: { left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
            width: { size: convertInchesToTwip(0.5), type: WidthType.DXA }
        });

        const createSectionTable = (title: string, tasks: string[], taskData: any) => {
            const header = new TableRow({
                children: [
                    new TableCell({ 
                        children: [new Paragraph({ text: "Descripción", style: "tableHeader" })],
                        borders: { left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                    }),
                    new TableCell({ 
                        children: [new Paragraph({ text: "Aplica", style: "tableHeader" })],
                        borders: { left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                    }),
                    new TableCell({ 
                        children: [new Paragraph({ text: "No Aplica", style: "tableHeader" })],
                        borders: { left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                    }),
                ]
            });

            const rows = tasks.map(task => {
                const taskKey = sanitizeTaskKey(task);
                const data = taskData[taskKey] || { aplica: false, noAplica: false };
                return new TableRow({
                    children: [
                        new TableCell({ 
                            children: [new Paragraph({ text: task, style: "tableCell" })],
                            borders: { left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        }),
                        createCheckCell(data.aplica),
                        createCheckCell(data.noAplica),
                    ]
                });
            });

            return new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [
                    new TableRow({
                        children: [new TableCell({ 
                            children: [new Paragraph({ text: title, style: "sectionTitle" })], 
                            columnSpan: 3, 
                            borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} 
                        })],
                    }),
                    header,
                    ...rows,
                ]
            });
        };
        
        const TitleAndConsecutivoTable = new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
                top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
            },
            rows: [
                new TableRow({
                    children: [
                        new TableCell({
                            children: [new Paragraph({
                                children: [new TextRun({ text: "FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", bold: true, size: 18 })],
                                alignment: AlignmentType.LEFT,
                            })],
                            verticalAlign: VerticalAlign.CENTER,
                             borders: { top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }},
                        }),
                        new TableCell({
                            children: [new Paragraph({
                                children: [new TextRun({ text: actaData.consecutivo || 'ACTA-XXXX', color: "FF0000", bold: true, size: 24 })],
                                alignment: AlignmentType.RIGHT,
                            })],
                            verticalAlign: VerticalAlign.CENTER,
                             borders: { top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }},
                        }),
                    ],
                }),
            ],
        });


        const doc = new Document({
            styles: {
                paragraphStyles: [
                    { id: "Normal", name: "Normal", run: { size: 18 } },
                    { id: "sectionTitle", name: "Section Title", basedOn: "Normal", run: { bold: true, size: 20, color: "000000" }, paragraph: { alignment: AlignmentType.CENTER } },
                    { id: "tableHeader", name: "Table Header", basedOn: "Normal", run: { bold: true }, paragraph: { alignment: AlignmentType.CENTER } },
                    { id: "tableCell", name: "Table Cell", basedOn: "Normal" },
                ]
            },
            sections: [{
                properties: {
                    type: SectionType.NEXT_PAGE,
                    pageSize: {
                        width: 12240, // 8.5 inches in twips
                        height: 20160, // 14 inches in twips
                    },
                },
                footers: {
                     default: new Footer({
                        children: [
                           ...(pieDePaginaBuffer ? [new Paragraph({
                                alignment: AlignmentType.CENTER,
                                children: [
                                    new ImageRun({
                                        data: pieDePaginaBuffer,
                                        transformation: {
                                            width: 600,
                                            height: 30,
                                        },
                                    }),
                                ],
                            })] : [new Paragraph({ text: "FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva", alignment: AlignmentType.CENTER })]
                          ),
                        ],
                    }),
                },
                children: [
                    new Paragraph({
                        alignment: AlignmentType.CENTER,
                        children: [new ImageRun({ data: headerImageBuffer, transformation: { width: 600, height: 90 } })]
                    }),
                    
                    TitleAndConsecutivoTable,

                    new Paragraph({ text: '' }), 
                    createSectionTable("HARDWARE - SOFTWARE", hardwareSoftwareTasksList, actaData.hardwareSoftwareTasks || {}),
                    new Paragraph({ text: '' }),
                    createSectionTable("CONECTIVIDAD - DATACENTER", conectividadTasksList, actaData.conectividadTasks || {}),
                    new Paragraph({ text: '' }),
                    createSectionTable("CAPACITACION Y ORIENTACION", capacitacionTasksList, actaData.capacitacionTasks || {}),
                    new Paragraph({ text: '' }),
                    createSectionTable("EVIDENCIAS", evidenciasTasksList, actaData.evidenciasTasks || {}),
                    new Paragraph({ text: '' }),
                    
                    new Paragraph({ text: `Observaciones: ${actaData.observaciones || 'N/A'}`, style: "tableCell"}),
                    new Paragraph({ text: '' }),
                    
                    new Table({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows: [
                            new TableRow({
                                children: [
                                    new TableCell({ children: [new Paragraph({ text: "Recibí a conformidad:" })] }),
                                    new TableCell({ children: [new Paragraph({ text: "Entrega a conformidad:" })] }),
                                ]
                            }),
                            new TableRow({
                                children: [
                                    new TableCell({
                                        children: [
                                            new Paragraph({text: actaData.firmaRecibiNombre || ''}),
                                            firmaRecibiBuffer ? new Paragraph({ children: [new ImageRun({ data: firmaRecibiBuffer, transformation: { width: 150, height: 75 } })] }) : new Paragraph({text: ''})
                                        ]
                                    }),
                                    new TableCell({
                                        children: [
                                            new Paragraph({text: actaData.firmaEntregaNombre || ''}),
                                            firmaEntregaBuffer ? new Paragraph({ children: [new ImageRun({ data: firmaEntregaBuffer, transformation: { width: 150, height: 75 } })] }) : new Paragraph({text: ''})
                                        ]
                                    }),
                                ]
                            })
                        ]
                    })
                ],
            }],
        });
        return doc;
    } catch (error) {
        console.error("Error creating DOCX:", error);
        toast({ title: "Error", description: "No se pudo generar el documento.", variant: "destructive" });
        return null;
    }
  };


  const handleDownloadDocx = async () => {
    setIsDownloading(true);
    toast({ title: "Generando Documento...", description: "Por favor, espera." });

    const doc = await generateDocx(acta);
    if (doc) {
        Packer.toBlob(doc).then(blob => {
            const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
            saveAs(blob, `acta-${safeConsecutivo}.docx`);
            toast({ title: "Documento Generado", description: "El archivo .docx se ha descargado." });
        }).catch(err => {
            console.error("Error packing DOCX:", err);
            toast({ title: "Error", description: "No se pudo empaquetar el documento.", variant: "destructive" });
        });
    }
    
    setIsDownloading(false);
  };
  
  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
        const [
            headerImageBuffer,
            firmaRecibiBuffer,
            firmaEntregaBuffer,
            pieDePaginaBuffer
        ] = await Promise.all([
            fetchImageAsBuffer("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
            fetchImageAsBuffer(acta.firmaRecibiFirma || ''),
            fetchImageAsBuffer(acta.firmaEntregaFirma || ''),
            fetchImageAsBuffer("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
        ]);

        if (!headerImageBuffer) throw new Error("No se pudo cargar la imagen del encabezado.");

        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'legal'
        });

        const margin = 10;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const contentWidth = pageWidth - margin * 2;
        let currentY = margin;

        // Header
        const headerImgProps = pdf.getImageProperties(headerImageBuffer as any);
        const headerAspectRatio = headerImgProps.height / headerImgProps.width;
        const headerPdfHeight = contentWidth * headerAspectRatio;
        pdf.addImage(headerImageBuffer as any, 'PNG', margin, currentY, contentWidth, headerPdfHeight);
        currentY += headerPdfHeight + 2;
        
        // Title and Consecutivo
        pdf.setFontSize(8).setFont("helvetica", "bold");
        pdf.text("FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", margin, currentY);
        pdf.setTextColor(255, 0, 0);
        pdf.setFontSize(10);
        const consecutivoText = acta.consecutivo || 'ACTA-XXXX';
        const consecutivoWidth = pdf.getStringUnitWidth(consecutivoText) * pdf.getFontSize() / pdf.internal.scaleFactor;
        pdf.text(consecutivoText, pageWidth - margin - consecutivoWidth, currentY);
        pdf.setTextColor(0, 0, 0);
        currentY += 8;

        const date = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();
        const year = format(date, 'yyyy');
        const month = format(date, 'MM');
        const day = format(date, 'dd');
        
        (pdf as any).autoTable({
            startY: currentY,
            body: [
                [
                    {
                        content: [
                            [{ content: 'FECHA', rowSpan: 2, styles: { halign: 'center', valign: 'middle', fontStyle: 'bold' } }, { content: 'AÑO', styles: { halign: 'center', fontStyle: 'bold' } }, { content: 'MES', styles: { halign: 'center', fontStyle: 'bold' } }, { content: 'DIA', styles: { halign: 'center', fontStyle: 'bold' } }],
                            [year, month, day],
                            [{ content: 'Semestre', styles: { fontStyle: 'bold' } }, { content: acta.semestre || '', colSpan: 3 }]
                        ],
                        styles: { cellPadding: 0, lineWidth: 0.1, lineColor: 0 }
                    },
                    {
                        content: [
                            [{ content: 'Nombre de Usuario:', styles: { fontStyle: 'bold' } }, { content: acta.nombreUsuario || '', colSpan: 2 }, { content: 'Cédula:', styles: { fontStyle: 'bold' } }, { content: acta.cedula || '' }],
                            [{ content: 'Cargo:', styles: { fontStyle: 'bold' } }, { content: acta.cargo || '', colSpan: 2 }, { content: 'Nivel:', styles: { fontStyle: 'bold' } }, { content: acta.nivel || '' }],
                            [{ content: 'Sede:', styles: { fontStyle: 'bold' } }, acta.sede || '', { content: 'Piso:', styles: { fontStyle: 'bold' } }, { content: acta.piso || '' }, { content: 'Tel:', styles: { fontStyle: 'bold' } }, { content: acta.tel || '' }],
                        ],
                        styles: { cellPadding: 0, lineWidth: 0.1, lineColor: 0 }
                    }
                ],
            ],
            theme: 'plain',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        currentY = (pdf as any).lastAutoTable.finalY + 5;

        (pdf as any).autoTable({
            startY: currentY,
            head: [[{ content: "Datos del Equipo y dispositivos", styles: { halign: 'center', fontStyle: 'bold' } }]],
            body: Array.isArray(acta.equipos) ? acta.equipos?.map(eq => [
                `Tipo: ${eq.tipo || ''}   Modelo: ${eq.modelo || ''}   Serial: ${eq.serial || ''}   Placa: ${eq.placa || ''}`
            ]) : [['No se han agregado equipos.']],
             theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            headStyles: { fillColor: [230, 230, 230], textColor: 0 },
            margin: { left: margin, right: margin }
        });
        currentY = (pdf as any).lastAutoTable.finalY + 5;


        const drawTaskTable = (title: string, tasks: string[], taskData: any) => {
            (pdf as any).autoTable({
                startY: currentY,
                head: [[
                    { content: title, colSpan: 3, styles: { halign: 'center', fontStyle: 'bold', fillColor: [220, 220, 220] } }
                ],
                [{ content: "Descripción", styles: { fontStyle: 'bold' } }, { content: "Aplica", styles: { fontStyle: 'bold', halign: 'center' } }, { content: "No Aplica", styles: { fontStyle: 'bold', halign: 'center' } }]],
                body: tasks.map(task => {
                    const taskKey = sanitizeTaskKey(task);
                    const data = taskData[taskKey] || { aplica: false, noAplica: false };
                    return [task, data.aplica ? 'X' : '', data.noAplica ? 'X' : ''];
                }),
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0,0,0] },
                headStyles: { fillColor: [230, 230, 230], textColor: 0 },
                columnStyles: { 0: { cellWidth: contentWidth * 0.7 }, 1: { cellWidth: contentWidth * 0.15, halign: 'center' }, 2: { cellWidth: contentWidth * 0.15, halign: 'center' } },
                margin: { left: margin, right: margin }
            });
            currentY = (pdf as any).lastAutoTable.finalY + 5;
        };

        drawTaskTable("HARDWARE - SOFTWARE", hardwareSoftwareTasksList, acta.hardwareSoftwareTasks || {});
        drawTaskTable("CONECTIVIDAD - DATACENTER", conectividadTasksList, acta.conectividadTasks || {});
        drawTaskTable("CAPACITACION Y ORIENTACION", capacitacionTasksList, acta.capacitacionTasks || {});
        drawTaskTable("EVIDENCIAS", evidenciasTasksList, acta.evidenciasTasks || {});
        
        pdf.setFontSize(8).setFont("helvetica", "normal");
        const obsLines = pdf.splitTextToSize(`Observaciones: ${acta.observaciones || 'N/A'}`, contentWidth);
        pdf.text(obsLines, margin, currentY);
        currentY += obsLines.length * 3.5 + 5;

        // Signatures
        const signatureY = currentY;
        pdf.text("Recibí a conformidad:", margin, signatureY);
        pdf.text("Entrega a conformidad:", pageWidth / 2 + margin / 2, signatureY);
        currentY += 5;
        
        if (firmaRecibiBuffer) {
            const f1Props = pdf.getImageProperties(firmaRecibiBuffer as any);
            pdf.addImage(firmaRecibiBuffer as any, 'PNG', margin, currentY, 50, 50 * f1Props.height / f1Props.width);
        }
        if (firmaEntregaBuffer) {
            const f2Props = pdf.getImageProperties(firmaEntregaBuffer as any);
            pdf.addImage(firmaEntregaBuffer as any, 'PNG', pageWidth / 2 + margin / 2, currentY, 50, 50 * f2Props.height / f2Props.width);
        }
        currentY += 25;
        pdf.text(acta.firmaRecibiNombre || '', margin, currentY);
        pdf.text(acta.firmaEntregaNombre || '', pageWidth / 2 + margin / 2, currentY);


        // Footer
        if (pieDePaginaBuffer) {
            const footerImgProps = pdf.getImageProperties(pieDePaginaBuffer as any);
            const footerAspectRatio = footerImgProps.height / footerImgProps.width;
            const footerPdfHeight = contentWidth * footerAspectRatio;
            pdf.addImage(pieDePaginaBuffer as any, 'PNG', margin, pageHeight - margin - footerPdfHeight, contentWidth, footerPdfHeight);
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
          <div className="flex gap-2">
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
            <Button onClick={handleDownloadDocx} disabled={isDownloading}>
              {isDownloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando DOCX...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" /> Descargar DOCX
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


"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, ImageRun, Header, Footer, PageSize, convertInchesToTwip, SectionType } from 'docx';
import { saveAs } from 'file-saver';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey } from '@/lib/schema';
import { format } from 'date-fns';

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

  const generateDocx = async (actaData: ActaData & { id: string }) => {
    try {
        const [icontecLogo, iqnetLogo, mutualserLogo, firmaRecibiBuffer, firmaEntregaBuffer, supersaludLogo] = await Promise.all([
            fetchImageAsBuffer("https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Ficontec-iso-9001-logo.png?alt=media&token=c22252a1-a0b4-43b3-847e-52594a317441"),
            fetchImageAsBuffer("https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Fiqnet-certified-logo.png?alt=media&token=75b7f6e0-4b13-4148-936e-ea78a483e540"),
            fetchImageAsBuffer("https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Fmutualser-logo.png?alt=media&token=b367d307-e54e-4f35-9833-8758b7333550"),
            fetchImageAsBuffer(actaData.firmaRecibiFirma || ''),
            fetchImageAsBuffer(actaData.firmaEntregaFirma || ''),
            fetchImageAsBuffer("https://firebasestorage.googleapis.com/v0/b/soportemutualser.appspot.com/o/images%2Fsupersalud.png?alt=media&token=13a89078-0c6f-4286-8217-153359560f4e"),
        ]);

        if (!icontecLogo || !iqnetLogo || !mutualserLogo || !supersaludLogo) {
            throw new Error("Could not load one or more header/watermark images.");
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
                        width: PageSize.LEGAL.width,
                        height: PageSize.LEGAL.height,
                    },
                },
                headers: {
                    default: new Header({
                        children: [
                             new Table({
                                width: { size: 100, type: WidthType.PERCENTAGE },
                                borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
                                rows: [
                                    new TableRow({
                                        children: [
                                            new TableCell({
                                                children: [new Paragraph({ children: [
                                                    new ImageRun({ data: icontecLogo, transformation: { width: 50, height: 50 } }),
                                                    new TextRun(" "),
                                                    new ImageRun({ data: iqnetLogo, transformation: { width: 50, height: 50 } })
                                                ]})],
                                                width: { size: 20, type: WidthType.PERCENTAGE },
                                            }),
                                            new TableCell({
                                                children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: mutualserLogo, transformation: { width: 150, height: 50 } })] })],
                                                width: { size: 60, type: WidthType.PERCENTAGE },
                                                verticalAlign: "center",
                                            }),
                                            new TableCell({
                                                children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new ImageRun({ data: supersaludLogo, transformation: { width: 120, height: 50 } })] })],
                                                width: { size: 20, type: WidthType.PERCENTAGE },
                                            }),
                                        ],
                                    }),
                                    new TableRow({
                                        children: [
                                            new TableCell({
                                                children: [new Paragraph({ text: "SC-CER812220 CO-SC-CER812220", style: "tableCell" })],
                                            }),
                                            new TableCell({
                                                children: [new Paragraph({ text: "FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", bold: true, alignment: AlignmentType.CENTER })],
                                            }),
                                            new TableCell({
                                                children: [new Paragraph({ children: [new TextRun({ text: actaData.consecutivo || 'ACTA-XXXX', color: "FF0000", bold: true })], alignment: AlignmentType.RIGHT })],
                                            })
                                        ]
                                    })
                                ],
                            }),
                        ],
                    }),
                },
                footers: {
                     default: new Footer({
                        children: [new Paragraph({ text: "FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva", alignment: AlignmentType.CENTER })],
                    }),
                },
                children: [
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
            <Button onClick={handleDownloadDocx} disabled={isDownloading}>
              {isDownloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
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

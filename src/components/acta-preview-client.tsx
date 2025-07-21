
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, ImageRun } from 'docx';
import { saveAs } from 'file-saver';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey } from '@/lib/schema';
import { format } from 'date-fns';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

async function fetchImageAsBuffer(url: string) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.statusText}`);
    }
    return await response.arrayBuffer();
}

export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloading, setIsDownloading] = useState(false);

  const generateDocx = async (actaData: ActaData & { id: string }) => {
    try {
        const headerImageBuffer = await fetchImageAsBuffer("https://i.ibb.co/DZ4D1TL/ECABEZADO.png");
        const footerImageBuffer = await fetchImageAsBuffer("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png");

        const firmaRecibiBuffer = actaData.firmaRecibiFirma ? await fetchImageAsBuffer(actaData.firmaRecibiFirma) : null;
        const firmaEntregaBuffer = actaData.firmaEntregaFirma ? await fetchImageAsBuffer(actaData.firmaEntregaFirma) : null;

        const createCheckCell = (checked?: boolean) => new TableCell({
            children: [new Paragraph({ text: checked ? "X" : "", alignment: AlignmentType.CENTER })],
            borders: { left: { style: BorderStyle.SINGLE, size: 1 }, right: { style: BorderStyle.SINGLE, size: 1 } },
        });

        const createSectionTable = (title: string, tasks: string[], taskData: any) => {
            const rows = tasks.map(task => {
                const taskKey = sanitizeTaskKey(task);
                const data = taskData[taskKey] || { aplica: false, noAplica: false };
                return new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph(task)] }),
                        createCheckCell(data.aplica),
                        createCheckCell(data.noAplica),
                    ]
                });
            });

            return new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [
                    new TableRow({
                        children: [new TableCell({ children: [new Paragraph({ text: title, heading: "Heading3", alignment: AlignmentType.CENTER })], columnSpan: 3 })],
                    }),
                    new TableRow({
                        children: [
                            new TableCell({ children: [new Paragraph("Descripción")] }),
                            new TableCell({ children: [new Paragraph("Aplica")] }),
                            new TableCell({ children: [new Paragraph("No Aplica")] }),
                        ]
                    }),
                    ...rows,
                ]
            });
        };

        const doc = new Document({
            sections: [{
                headers: {
                    default: new Paragraph({
                        children: [new ImageRun({ data: headerImageBuffer, transformation: { width: 600, height: 75 } })],
                    }),
                },
                footers: {
                    default: new Paragraph({
                        children: [new ImageRun({ data: footerImageBuffer, transformation: { width: 600, height: 50 } })],
                    }),
                },
                children: [
                    new Paragraph({
                        children: [
                            new TextRun({ text: "FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", bold: true }),
                            new TextRun({ text: `\t${actaData.consecutivo || acta.id}`, color: "FF0000", bold: true }),
                        ],
                        alignment: AlignmentType.END,
                    }),
                    new Paragraph(" "), // Spacer
                    
                    // Main info table will be complex to build here, let's keep it simple for now or create a helper
                    
                    createSectionTable("HARDWARE - SOFTWARE", hardwareSoftwareTasksList, actaData.hardwareSoftwareTasks),
                    new Paragraph(" "),
                    createSectionTable("CONECTIVIDAD - DATACENTER", conectividadTasksList, actaData.conectividadTasks),
                    new Paragraph(" "),
                    createSectionTable("CAPACITACION Y ORIENTACION", capacitacionTasksList, actaData.capacitacionTasks),
                     new Paragraph(" "),
                    createSectionTable("EVIDENCIAS", evidenciasTasksList, actaData.evidenciasTasks),
                    new Paragraph(" "),
                    new Paragraph({ text: `Observaciones: ${actaData.observaciones || 'N/A'}`, heading: "Heading2" }),
                    new Paragraph(" "),
                    
                    // Signature section
                    new Table({
                        width: { size: 100, type: WidthType.PERCENTAGE },
                        rows: [
                            new TableRow({
                                children: [
                                    new TableCell({ children: [new Paragraph("Recibí a conformidad:"), new Paragraph(actaData.firmaRecibiNombre || '')] }),
                                    new TableCell({ children: [new Paragraph("Entrega a conformidad:"), new Paragraph(actaData.firmaEntregaNombre || '')] }),
                                ]
                            }),
                            new TableRow({
                                children: [
                                    new TableCell({
                                        children: firmaRecibiBuffer ? [new Paragraph({ children: [new ImageRun({ data: firmaRecibiBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph(" ")]
                                    }),
                                    new TableCell({
                                        children: firmaEntregaBuffer ? [new Paragraph({ children: [new ImageRun({ data: firmaEntregaBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph(" ")]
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

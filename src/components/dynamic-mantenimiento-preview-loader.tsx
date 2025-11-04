
"use client";

import { useState } from 'react';
import type { ActaData } from '@/lib/schema';
import { Button } from '@/components/ui/button';
import { Download, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, ImageRun, Header, Footer, ShadingType, VerticalAlign } from 'docx';
import { saveAs } from 'file-saver';
import { format } from 'date-fns';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum } from '@/lib/schema';

const fetchImageAsBuffer = async (url: string): Promise<Buffer | null> => {
    if (!url) return null;
    try {
        const finalUrl = url.startsWith('data:') ? url : `https://images.weserv.nl/?url=${encodeURIComponent(url.trim())}&output=png`;
        const response = await fetch(finalUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image from ${url}. Status: ${response.statusText}`);
            return null;
        }
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
};

const createHeader = (imageBuffer: Buffer) => {
    return new Header({
        children: [new Paragraph({
            children: [new ImageRun({ data: imageBuffer, transformation: { width: 600, height: 75 } })],
        })],
    });
};

const createFooter = (imageBuffer: Buffer) => {
    return new Footer({
        children: [new Paragraph({
            children: [new ImageRun({ data: imageBuffer, transformation: { width: 600, height: 30 } })],
            alignment: AlignmentType.CENTER
        })],
    });
};

const createCell = (text: string, bold = false, align: AlignmentType = AlignmentType.LEFT, backgroundColor?: string) => {
    const textRun = new TextRun({ text, bold, size: 16 }); // 8pt
    const paragraph = new Paragraph({ children: [textRun], alignment: align });
    const cellOptions: any = {
        children: [paragraph],
        verticalAlign: VerticalAlign.CENTER,
        margins: { top: 40, bottom: 40, left: 40, right: 40 },
    };
    if (backgroundColor) {
        cellOptions.shading = { fill: backgroundColor, type: ShadingType.CLEAR, color: "auto" };
    }
    return new TableCell(cellOptions);
};

const createCheckboxCell = (checked: boolean) => {
    return createCell(checked ? 'X' : '', true, AlignmentType.CENTER);
};

export default function DynamicMantenimientoPreviewLoader({ acta }: { acta: ActaData }) {
    const [isDownloading, setIsDownloading] = useState(false);
    const { toast } = useToast();

    const handleDownload = async () => {
        setIsDownloading(true);
        toast({ title: 'Generando Documento...', description: 'Por favor, espera un momento.' });

        try {
            const [headerImgBuffer, footerImgBuffer, firmaRecibiBuffer, firmaEntregaBuffer] = await Promise.all([
                fetchImageAsBuffer("https://i.ibb.co/JWCVcrS8/ECABEZADO.png"),
                fetchImageAsBuffer("https://i.ibb.co/4w1zvJKL/pie-de-pagina.png"),
                fetchImageAsBuffer(acta.firmaRecibiFirma || ''),
                fetchImageAsBuffer(acta.firmaEntregaFirma || ''),
            ]);

            if (!headerImgBuffer || !footerImgBuffer) {
                throw new Error("No se pudieron cargar las imágenes de encabezado o pie de página.");
            }

            const header = createHeader(headerImgBuffer);
            const footer = createFooter(footerImgBuffer);

            const fechaMantenimiento = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento as string) : new Date();

            const tableHeader = new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [
                    new TableRow({
                        children: [
                            new TableCell({
                                children: [
                                    new Table({
                                        width: { size: 100, type: WidthType.PERCENTAGE },
                                        rows: [
                                            new TableRow({ children: [createCell('FECHA', true, AlignmentType.CENTER, "D9D9D9")] }),
                                            new TableRow({ children: [
                                                new TableCell({ children: [
                                                    new Table({
                                                        width: { size: 100, type: WidthType.PERCENTAGE },
                                                        rows: [
                                                            new TableRow({ children: [createCell('AÑO', true, AlignmentType.CENTER, "D9D9D9"), createCell('MES', true, AlignmentType.CENTER, "D9D9D9"), createCell('DIA', true, AlignmentType.CENTER, "D9D9D9")] }),
                                                            new TableRow({ children: [createCell(format(fechaMantenimiento, 'yyyy')), createCell(format(fechaMantenimiento, 'MM')), createCell(format(fechaMantenimiento, 'dd'))] })
                                                        ]
                                                    })
                                                ]}),
                                            ]}),
                                            new TableRow({ children: [createCell(`Semestre: ${acta.semestre || ''}`, false, AlignmentType.LEFT)]})
                                        ]
                                    })
                                ],
                                width: { size: 25, type: WidthType.PERCENTAGE }
                            }),
                            new TableCell({
                                children: [
                                    new Table({
                                        width: { size: 100, type: WidthType.PERCENTAGE },
                                        rows: [
                                            new TableRow({ children: [createCell('Nombre de Usuario:', true, AlignmentType.LEFT, "D9D9D9"), createCell(acta.nombreUsuario || ''), createCell('Cedula:', true, AlignmentType.LEFT, "D9D9D9"), createCell(acta.cedula || '')] }),
                                            new TableRow({ children: [createCell('Cargo:', true, AlignmentType.LEFT, "D9D9D9"), createCell(acta.cargo || ''), createCell('Nivel:', true, AlignmentType.LEFT, "D9D9D9"), createCell(acta.nivel || '')] }),
                                            new TableRow({ children: [createCell('Sede:', true, AlignmentType.LEFT, "D9D9D9"), createCell(acta.sede || ''), createCell('Piso:', true, AlignmentType.LEFT, "D9D9D9"), createCell(acta.piso || '')] }),
                                            new TableRow({ children: [createCell('Teléfono:', true, AlignmentType.LEFT, "D9D9D9"), new TableCell({ children: [new Paragraph(acta.tel || '')], colSpan: 3 })] })
                                        ]
                                    })
                                ],
                                width: { size: 75, type: WidthType.PERCENTAGE }
                            }),
                        ]
                    })
                ],
            });

            const equiposRows = (acta.equipos || []).map(equipo => new TableRow({
                children: [
                    createCell(equipo.tipo.replace('_', ' '), true, AlignmentType.LEFT, "D9D9D9"),
                    createCell(`Modelo: ${equipo.modelo || ''}`),
                    createCell(`Serial: ${equipo.serial || ''}`),
                    createCell(`Placa: ${equipo.placa || ''}`),
                ]
            }));

            const componentesText = Object.entries(acta.componentes || {}).map(([key, value]) => `${key} ${value ? '[X]' : '[ ]'}`).join('   ');
            const tableEquipos = new Table({
                 width: { size: 100, type: WidthType.PERCENTAGE },
                 rows: [
                     new TableRow({
                        children: [new TableCell({ children: [new Paragraph({ text: "Datos del Equipo y dispositivos", style: "strong" })], colSpan: 4, shading: { fill: "1F2937", color: "FFFFFF", type: ShadingType.CLEAR } })],
                     }),
                     ...equiposRows,
                     new TableRow({ children: [createCell('Componentes', true, AlignmentType.LEFT, "D9D9D9"), new TableCell({ children: [new Paragraph(componentesText)], colSpan: 3 })]}),
                     new TableRow({ children: [createCell('NOVEDAD ENCONTRADA:', true, AlignmentType.LEFT, "D9D9D9"), new TableCell({ children: [new Paragraph(acta.novedadEncontrada || '')], colSpan: 3 })]}),
                 ]
            });
            
            const createTasksTable = (title: string, tasks: string[], data: Record<string, { aplica?: boolean; noAplica?: boolean }> | undefined) => {
                const taskRows = tasks.map(task => {
                    const taskKey = task.replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();
                    const taskData = data?.[taskKey];
                    return new TableRow({
                        children: [
                            createCell(task),
                            createCheckboxCell(taskData?.aplica ?? false),
                            createCheckboxCell(taskData?.noAplica ?? false),
                        ],
                    });
                });

                return new Table({
                    width: { size: 100, type: WidthType.PERCENTAGE },
                    rows: [
                        new TableRow({ children: [new TableCell({ children: [new Paragraph({ text: title, style: "strong" })], colSpan: 3, shading: { fill: "1F2937", color: "FFFFFF", type: ShadingType.CLEAR } })] }),
                        new TableRow({ children: [createCell('Descripción', true, AlignmentType.CENTER, "D9D9D9"), createCell('APLICA', true, AlignmentType.CENTER, "D9D9D9"), createCell('NO APLICA', true, AlignmentType.CENTER, "D9D9D9")] }),
                        ...taskRows,
                    ],
                });
            };

            const tableHardware = createTasksTable("HARDWARE - SOFTWARE", hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
            const tableConectividad = createTasksTable("CONECTIVIDAD - DATACENTER", conectividadTasksList, acta.conectividadTasks);
            const tableCapacitacion = createTasksTable("CAPACITACION Y ORIENTACION", capacitacionTasksList, acta.capacitacionTasks);
            const tableEvidencias = createTasksTable("EVIDENCIAS", evidenciasTasksList, acta.evidenciasTasks);

            const tableObservaciones = new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [
                    new TableRow({ children: [new TableCell({ children: [new Paragraph({ text: "OBSERVACIONES", style: "strong" })], shading: { fill: "1F2937", color: "FFFFFF", type: ShadingType.CLEAR } })] }),
                    new TableRow({ children: [new TableCell({ children: [new Paragraph(acta.observaciones || '')], verticalAlign: VerticalAlign.TOP })], height: { value: 1200, rule: 'atLeast' } }),
                ]
            });
            
            const firmaRecibiCell = new TableCell({
                children: [
                    new Paragraph({ children: [firmaRecibiBuffer ? new ImageRun({ data: firmaRecibiBuffer, transformation: { width: 150, height: 75 } }) : new TextRun('')], alignment: AlignmentType.CENTER }),
                    new Paragraph({ text: "________________________", alignment: AlignmentType.CENTER }),
                    new Paragraph({ text: acta.firmaRecibiNombre || '', alignment: AlignmentType.CENTER }),
                    new Paragraph({ text: "Recibí a conformidad", bold: true, alignment: AlignmentType.CENTER })
                ],
                width: { size: 50, type: WidthType.PERCENTAGE }
            });

            const firmaEntregaCell = new TableCell({
                children: [
                    new Paragraph({ children: [firmaEntregaBuffer ? new ImageRun({ data: firmaEntregaBuffer, transformation: { width: 150, height: 75 } }) : new TextRun('')], alignment: AlignmentType.CENTER }),
                    new Paragraph({ text: "________________________", alignment: AlignmentType.CENTER }),
                    new Paragraph({ text: acta.firmaEntregaNombre || '', alignment: AlignmentType.CENTER }),
                    new Paragraph({ text: "Entregué a conformidad", bold: true, alignment: AlignmentType.CENTER })
                ],
                width: { size: 50, type: WidthType.PERCENTAGE }
            });
            
            const tableFirmas = new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [new TableRow({ children: [firmaRecibiCell, firmaEntregaCell] })],
                borders: {
                    top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                    bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                    left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                    right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                    insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                    insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                }
            });


            const doc = new Document({
                sections: [{
                    headers: { default: header },
                    footers: { default: footer },
                    children: [
                        new Paragraph({ text: "FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", alignment: AlignmentType.CENTER, style: "strong" }),
                        new Paragraph({ text: " ", spacing: { after: 200 } }),
                        tableHeader,
                        new Paragraph({ text: " ", spacing: { after: 200 } }),
                        tableEquipos,
                        new Paragraph({ text: " ", spacing: { after: 200 } }),
                        tableHardware,
                        new Paragraph({ text: " ", spacing: { after: 200 } }),
                        tableConectividad,
                        new Paragraph({ text: " ", spacing: { after: 200 } }),
                        tableCapacitacion,
                        new Paragraph({ text: " ", spacing: { after: 200 } }),
                        tableEvidencias,
                        new Paragraph({ text: " ", spacing: { after: 200 } }),
                        tableObservaciones,
                        new Paragraph({ text: " ", spacing: { after: 400 } }),
                        tableFirmas,
                    ],
                }],
                styles: {
                    paragraph: {
                        run: { size: 16 } // 8pt
                    },
                    strong: {
                        run: { bold: true, size: 16 }
                    }
                }
            });

            const blob = await Packer.toBlob(doc);
            saveAs(blob, `acta-${acta.consecutivo || 'preview'}.docx`);
            toast({ title: 'Documento Generado', description: 'El acta se ha descargado como un archivo de Word.' });

        } catch (error) {
            console.error("Error generating DOCX:", error);
            toast({ title: "Error", description: "No se pudo generar el documento.", variant: "destructive" });
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <Button onClick={handleDownload} disabled={isDownloading}>
            {isDownloading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Descargando...
                </>
            ) : (
                <>
                    <Download className="mr-2 h-4 w-4" />
                    Descargar DOCX
                </>
            )}
        </Button>
    );
}

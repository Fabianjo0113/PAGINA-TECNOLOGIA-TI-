
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2, FileText } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, BorderStyle, AlignmentType, ImageRun, Header, Footer, SectionType, VerticalAlign, ShadingType } from 'docx';
import { saveAs } from 'file-saver';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, sanitizeTaskKey, ComponentesEnum } from '@/lib/schema';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { es } from 'date-fns/locale';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

async function fetchImageAsBuffer(url: string): Promise<Buffer | null> {
    if (!url) return null;
    try {
        // Handle blob URLs, data URLs, and external URLs appropriately
        let finalUrl = url;
        if (!url.startsWith('data:') && !url.startsWith('blob:')) {
            finalUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        }
        
        const response = await fetch(finalUrl);

        if (!response.ok) {
            console.error(`Failed to fetch image from ${url}: ${response.status} ${response.statusText}`);
            return null;
        }
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
}

async function fetchImageAsBase64(url: string): Promise<string | null> {
    if (!url) return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        const response = await fetch(`https://images.weserv.nl/?url=${encodeURIComponent(url)}`);
        if (!response.ok) return null;
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error("Error fetching image as base64:", error);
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
            fetchImageAsBuffer("https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png"),
        ]);

        if (!headerImageBuffer) {
            throw new Error("Could not load header image.");
        }

        const createCheckCell = (checked?: boolean) => new TableCell({
            children: [new Paragraph({ text: checked ? "X" : "", alignment: AlignmentType.CENTER })],
            borders: { left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
            width: { size: 10, type: WidthType.PERCENTAGE }
        });

        const createSectionTable = (title: string, tasks: string[], taskData: any) => {
            const header = new TableRow({
                children: [
                    new TableCell({ 
                        children: [new Paragraph({ text: "Descripción", style: "tableHeader" })],
                        shading: { type: ShadingType.CLEAR, fill: "D9D9D9" },
                        borders: { left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                    }),
                    new TableCell({ 
                        children: [new Paragraph({ text: "APLICA", style: "tableHeader" })],
                        shading: { type: ShadingType.CLEAR, fill: "D9D9D9" },
                        borders: { left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        width: { size: 10, type: WidthType.PERCENTAGE }
                    }),
                    new TableCell({ 
                        children: [new Paragraph({ text: "NO APLICA", style: "tableHeader" })],
                        shading: { type: ShadingType.CLEAR, fill: "D9D9D9" },
                        borders: { left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        width: { size: 10, type: WidthType.PERCENTAGE }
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
                            shading: { type: ShadingType.CLEAR, fill: "D9D9D9" },
                            borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} 
                        })],
                    }),
                    header,
                    ...rows,
                ]
            });
        };
        
        const date = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();
        const year = format(date, 'yyyy');
        const month = format(date, 'MM');
        const day = format(date, 'dd');

        const fechaTable = new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
                new TableRow({ children: [ new TableCell({ children: [new Paragraph({ text: "FECHA", style: "tableHeader" })], verticalAlign: VerticalAlign.CENTER, rowSpan: 2, borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph({ text: "AÑO", style: "tableHeader" })], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph({ text: "MES", style: "tableHeader" })], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph({ text: "DIA", style: "tableHeader" })], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph(year)], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(month)], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(day)], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }) ] }),
                new TableRow({ children: [ new TableCell({ children: [new Paragraph({ text: "Semestre", style: "tableHeader" })], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(acta.semestre || '')], columnSpan: 3, borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }) ] }),
            ]
        });

        const userInfoTable = new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: [ new TableCell({ children: [new Paragraph("Nombre de Usuario:")], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(acta.nombreUsuario || '')], columnSpan: 2, borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph("Cédula:")], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(acta.cedula || '')], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }) ] }),
            new TableRow({ children: [ new TableCell({ children: [new Paragraph("Cargo:")], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(acta.cargo || '')], columnSpan: 2, borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph("Nivel:")], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(acta.nivel || '')], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }) ] }),
            new TableRow({ children: [ new TableCell({ children: [new Paragraph("Sede:")], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(acta.sede || '')], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph("Piso:")], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(acta.piso || '')], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }), new TableCell({ children: [new Paragraph(`Tel: ${acta.tel || 'N/A'}`)], borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} }) ] }),
          ]
        });

        const mainInfoTable = new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            columnWidths: [42, 58],
            rows: [ new TableRow({ children: [ new TableCell({ children: [fechaTable], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }} }), new TableCell({ children: [userInfoTable], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }} }) ], borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }} }) ]
        });
        
        const equiposTable = new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
                new TableRow({ children: [new TableCell({ children: [new Paragraph({ text: "Datos del Equipo y dispositivos", style: "sectionTitle" })], columnSpan: 4, shading: { type: ShadingType.CLEAR, fill: "D9D9D9" }, borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} })] }),
                ...(acta.equipos || []).map(eq => new TableRow({
                    children: [
                        new TableCell({ children: [new Paragraph({text: `${eq.tipo || ''}:`, style: 'tableHeader'})]}),
                        new TableCell({ children: [new Paragraph({text: `Modelo: ${eq.modelo || ''}`})]}),
                        new TableCell({ children: [new Paragraph({text: `Serial: ${eq.serial || ''}`})]}),
                        new TableCell({ children: [new Paragraph({text: `Placa: ${eq.placa || ''}`})]}),
                    ]
                }))
            ]
        });

        const componentesTable = new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
                new TableRow({ children: [new TableCell({ children: [new Paragraph({ text: "Componentes", style: "sectionTitle" })], columnSpan: ComponentesEnum.length, shading: { type: ShadingType.CLEAR, fill: "D9D9D9" }, borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }} })]}),
                new TableRow({
                    children: ComponentesEnum.map(comp => new TableCell({
                        children: [new Paragraph({ text: `${acta.componentes?.[comp] ? '☑' : '☐'} ${comp}`})]
                    }))
                }),
                new TableRow({ children: [new TableCell({ children: [new Paragraph(`NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || ''}`)], columnSpan: ComponentesEnum.length, borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" } } })]})
            ]
        });
        
        const observacionesYFirmasTable = new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
                new TableRow({
                    children: [new TableCell({ 
                        children: [new Paragraph({ text: "OBSERVACIONES", style: "tableHeader", alignment: AlignmentType.LEFT })],
                        borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        columnSpan: 3 
                    })],
                }),
                new TableRow({
                    children: [new TableCell({ 
                        children: [new Paragraph(actaData.observaciones || 'N/A')],
                        borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        columnSpan: 3,
                    })],
                }),
                new TableRow({
                    children: [
                        new TableCell({ 
                            children: [new Paragraph({ text: "Recibí a conformidad:", style: "tableHeader", alignment: AlignmentType.LEFT })],
                            borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        }),
                        new TableCell({ 
                            children: [new Paragraph(actaData.firmaRecibiNombre || '')],
                             borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        }),
                         new TableCell({ 
                            children: firmaRecibiBuffer ? [new Paragraph({ children: [new ImageRun({ data: firmaRecibiBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph("No hay firma.")],
                             borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        }),
                    ]
                }),
                 new TableRow({
                    children: [
                        new TableCell({ 
                            children: [new Paragraph({ text: "Entrega a conformidad:", style: "tableHeader", alignment: AlignmentType.LEFT })],
                            borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        }),
                        new TableCell({ 
                            children: [new Paragraph(actaData.firmaEntregaNombre || '')],
                            borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        }),
                         new TableCell({ 
                            children: firmaEntregaBuffer ? [new Paragraph({ children: [new ImageRun({ data: firmaEntregaBuffer, transformation: { width: 150, height: 75 } })] })] : [new Paragraph("No hay firma.")],
                            borders: { top: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, bottom: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, left: { style: BorderStyle.SINGLE, size: 1, color: "000000" }, right: { style: BorderStyle.SINGLE, size: 1, color: "000000" }},
                        }),
                    ]
                })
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
                    pageSize: { width: 12240, height: 15840 }, // Letter size
                },
                headers: {
                    default: new Header({
                        children: [
                           new Paragraph({
                                alignment: AlignmentType.CENTER,
                                children: [new ImageRun({ data: headerImageBuffer, transformation: { width: 600, height: 90 } })]
                           }),
                           new Paragraph({ children: [new TextRun({ text: "FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", bold: true, size: 18 })], alignment: AlignmentType.CENTER }),
                           new Paragraph({ text: '' }), // Spacer
                           new Paragraph({ text: '' }), // Spacer
                        ],
                    }),
                },
                footers: {
                     default: new Footer({
                        children: [
                           ...(pieDePaginaBuffer ? [new Paragraph({
                                alignment: AlignmentType.CENTER,
                                children: [ new ImageRun({ data: pieDePaginaBuffer, transformation: { width: 600, height: 30 } }) ],
                            })] : [new Paragraph({ text: "FOR-TIC-02 Versión 02(03) Aprobado 2019-09-27 | Aprueba: Junta Directiva", alignment: AlignmentType.CENTER })]
                          ),
                        ],
                    }),
                },
                children: [
                    mainInfoTable,
                    new Paragraph({ text: '' }),
                    equiposTable,
                    new Paragraph({ text: '' }),
                    componentesTable,
                    new Paragraph({ text: '' }),
                    createSectionTable("HARDWARE - SOFTWARE", hardwareSoftwareTasksList, actaData.hardwareSoftwareTasks || {}),
                    new Paragraph({ text: '' }),
                    createSectionTable("CONECTIVIDAD - DATACENTER", conectividadTasksList, actaData.conectividadTasks || {}),
                    new Paragraph({ text: '' }),
                    createSectionTable("CAPACITACION Y ORIENTACION", capacitacionTasksList, actaData.capacitacionTasks || {}),
                    new Paragraph({ text: '' }),
                    createSectionTable("EVIDENCIAS", evidenciasTasksList, actaData.evidenciasTasks || {}),
                    new Paragraph({ text: '', pageBreakBefore: true }), // Force observations and signatures to next page if needed
                    observacionesYFirmasTable,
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
            headerImageBase64,
            firmaRecibiBase64,
            firmaEntregaBase64,
            pieDePaginaBase64
        ] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
            fetchImageAsBase64(acta.firmaRecibiFirma || ''),
            fetchImageAsBase64(acta.firmaEntregaFirma || ''),
            fetchImageAsBase64("https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png"),
        ]);

        if (!headerImageBase64) throw new Error("No se pudo cargar la imagen del encabezado.");

        const pdf = new jsPDF({
            orientation: 'p',
            unit: 'mm',
            format: 'letter'
        });

        const margin = 15;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        let headerHeight = 0; 
        
        const addHeader = (doc: jsPDF) => {
            const headerImgProps = pdf.getImageProperties(headerImageBase64);
            const headerAspectRatio = headerImgProps.height / headerImgProps.width;
            const headerPdfHeight = (pageWidth - margin * 2) * headerAspectRatio;
            
            doc.addImage(headerImageBase64, 'PNG', margin, margin, pageWidth - margin * 2, headerPdfHeight);
            
            doc.setFontSize(8).setFont("helvetica", "bold");
            doc.text("FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS", pageWidth / 2, margin + headerPdfHeight + 2, { align: 'center' });
            
            headerHeight = margin + headerPdfHeight + 5; 
            return headerHeight;
        };
        
        const addFooter = (doc: jsPDF) => {
             if (pieDePaginaBase64) {
                const footerImgProps = pdf.getImageProperties(pieDePaginaBase64);
                const footerAspectRatio = footerImgProps.height / footerImgProps.width;
                const footerPdfHeight = (pageWidth - margin * 2) * footerAspectRatio;
                doc.addImage(pieDePaginaBase64, 'PNG', margin, pageHeight - margin - footerPdfHeight, pageWidth - margin * 2, footerPdfHeight);
            }
        };
        
        let currentPage = 1;
        const addPageWithHeaderFooter = () => {
            if (currentPage > 1) {
                pdf.addPage();
            }
            addHeader(pdf);
            addFooter(pdf);
            currentPage++;
            return headerHeight;
        }

        const drawTaskTable = (startY: number, title: string, tasks: string[], taskData: any) => {
            let finalY = (pdf as any).lastAutoTable.finalY || startY;
            const availableSpace = pageHeight - finalY - margin - 20; // Space for footer
            const tableHeight = (tasks.length + 2) * 6; // Approximation

            if (tableHeight > availableSpace && finalY > headerHeight) { // Don't add a new page if we just added one
                finalY = addPageWithHeaderFooter();
            }

            (pdf as any).autoTable({
                startY: finalY,
                head: [
                    [{ content: title, colSpan: 3, styles: { halign: 'center', fontStyle: 'bold', fillColor: [220, 220, 220] } }],
                    [{ content: "Descripción", styles: { fontStyle: 'bold' } }, { content: "Aplica", styles: { fontStyle: 'bold', halign: 'center' } }, { content: "No Aplica", styles: { fontStyle: 'bold', halign: 'center' } }]
                ],
                body: tasks.map(task => {
                    const taskKey = sanitizeTaskKey(task);
                    const data = taskData[taskKey] || { aplica: false, noAplica: false };
                    return [task, data.aplica ? 'X' : '', data.noAplica ? 'X' : ''];
                }),
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: [0,0,0] },
                columnStyles: { 0: { cellWidth: (pageWidth - margin*2) * 0.7 }, 1: { cellWidth: (pageWidth - margin*2) * 0.15, halign: 'center' }, 2: { cellWidth: (pageWidth - margin*2) * 0.15, halign: 'center' } },
                margin: { left: margin, right: margin },
                didDrawPage: (data: any) => {
                    if (data.pageNumber >= currentPage) {
                         addHeader(pdf);
                         addFooter(pdf);
                         data.cursor.y = headerHeight;
                         currentPage++;
                    }
                }
            });
            return (pdf as any).lastAutoTable.finalY;
        };
        
        let currentY = addPageWithHeaderFooter();
        
        pdf.setFontSize(10).setFont("helvetica", "bold");
        pdf.text(acta.consecutivo || 'ACTA-XXXX', pageWidth - margin, currentY - 8, { align: 'right' });
        
        const date = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();
        const year = format(date, 'yyyy');
        const month = format(date, 'MM');
        const day = format(date, 'dd');
        
        const fechaTableStartY = currentY;
        (pdf as any).autoTable({
            startY: fechaTableStartY,
            body: [
                [{ content: `FECHA`, rowSpan: 2, styles: { halign: 'center', valign: 'middle', fontStyle: 'bold' } }, { content: 'AÑO', styles: { fontStyle: 'bold' } }, { content: 'MES', styles: { fontStyle: 'bold' } }, { content: 'DIA', styles: { fontStyle: 'bold' } }],
                [year, month, day],
                [{ content: `Semestre`, styles: { fontStyle: 'bold' } }, { content: acta.semestre || '', colSpan: 3 }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, halign: 'center' },
            tableWidth: (pageWidth - (margin * 2)) * 0.4 - 1,
            margin: { left: margin }
        });

        (pdf as any).autoTable({
            startY: fechaTableStartY,
            body: [
                [{ content: 'Nombre de Usuario:', styles: { fontStyle: 'bold' } }, { content: acta.nombreUsuario || '', colSpan: 2 }, { content: 'Cédula:', styles: { fontStyle: 'bold' } }, { content: acta.cedula || '' }],
                [{ content: 'Cargo:', styles: { fontStyle: 'bold' } }, { content: acta.cargo || '', colSpan: 2 }, { content: 'Nivel:', styles: { fontStyle: 'bold' } }, { content: acta.nivel || '' }],
                [{ content: 'Sede:', styles: { fontStyle: 'bold' } }, { content: acta.sede || '' }, { content: 'Piso:', styles: { fontStyle: 'bold' } }, { content: acta.piso || '' }, { content: `Tel: ${acta.tel || 'N/A'}`, styles: { fontStyle: 'bold' } }],
            ],
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            tableWidth: (pageWidth - (margin * 2)) * 0.6,
            margin: { left: margin + (pageWidth - (margin * 2)) * 0.4 }
        });

        currentY = (pdf as any).lastAutoTable.finalY + 3;
        
        const equiposBody = Array.isArray(acta.equipos) && acta.equipos.length > 0
            ? acta.equipos.map(eq => [
                { content: `${eq.tipo || ''}:`, styles: { fontStyle: 'bold' } },
                `Modelo: ${eq.modelo || ''}`,
                `Serial: ${eq.serial || ''}`,
                `Placa: ${eq.placa || ''}`
            ])
            : [[{ content: 'No se han agregado equipos.', colSpan: 4, styles: { halign: 'center' } }]];

        (pdf as any).autoTable({
            startY: currentY,
            head: [
              [{ content: "Datos del Equipo y dispositivos", colSpan: 4, styles: { halign: 'center', fontStyle: 'bold', fillColor: [220, 220, 220] } }],
            ],
            body: equiposBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            headStyles: { fontStyle: 'bold', fillColor: [240, 240, 240] },
            margin: { left: margin, right: margin }
        });
        currentY = (pdf as any).lastAutoTable.finalY + 3;
        
        const checkMark = "X";
        const componentCells = ComponentesEnum.map(comp => ({
          content: `${acta.componentes?.[comp] ? `[${checkMark}]` : '[  ]'} ${comp}`,
          styles: { halign: 'left', cellPadding: 0.5 }
        }));
        
        (pdf as any).autoTable({
            startY: currentY,
            head: [[{ content: "Componentes", colSpan: ComponentesEnum.length, styles: { halign: 'center', fontStyle: 'bold', fillColor: [220, 220, 220] } }]],
            body: [
              componentCells,
              [{ content: `NOVEDAD ENCONTRADA: ${acta.novedadEncontrada || ''}`, colSpan: ComponentesEnum.length, styles: { fontStyle: 'bold', cellPadding: 1.5 } }]
            ],
            theme: 'grid',
            styles: { fontSize: 7, lineWidth: 0.1, lineColor: [0, 0, 0] },
            margin: { left: margin, right: margin }
        });
        currentY = (pdf as any).lastAutoTable.finalY + 3;

        currentY = drawTaskTable(currentY, "HARDWARE - SOFTWARE", hardwareSoftwareTasksList, acta.hardwareSoftwareTasks || {});
        currentY = drawTaskTable(currentY, "CONECTIVIDAD - DATACENTER", conectividadTasksList, acta.conectividadTasks || {});
        currentY = drawTaskTable(currentY, "CAPACITACION Y ORIENTACION", capacitacionTasksList, acta.capacitacionTasks || {});
        currentY = drawTaskTable(currentY, "EVIDENCIAS", evidenciasTasksList, acta.evidenciasTasks || {});
        
        const signatureSectionHeight = 60; 
        if (currentY + signatureSectionHeight > pageHeight - margin - 20) { 
             currentY = addPageWithHeaderFooter();
        }

        (pdf as any).autoTable({
            startY: currentY,
            head: [[{ content: 'OBSERVACIONES', styles: { fontStyle: 'bold', fillColor: [220,220,220] }}]],
            body: [[{ content: acta.observaciones || 'N/A', styles: { minCellHeight: 20 } }]],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin },
            didDrawPage: (data: any) => { if (data.pageNumber >= currentPage) { addHeader(pdf); addFooter(pdf); data.cursor.y = headerHeight; currentPage++; } }
        });
        currentY = (pdf as any).lastAutoTable.finalY;

        const signatureBody = [
          [
            { content: 'Recibí a conformidad:', styles: { fontStyle: 'bold' } },
            acta.firmaRecibiNombre || '',
            { body: firmaRecibiBase64 ? [[{ image: firmaRecibiBase64, width: 40, height: 15 }]] : [['No hay firma.']], styles: { minCellHeight: 20 } }
          ],
          [
            { content: 'Entrega a conformidad:', styles: { fontStyle: 'bold' } },
            acta.firmaEntregaNombre || '',
            { body: firmaEntregaBase64 ? [[{ image: firmaEntregaBase64, width: 40, height: 15 }]] : [['No hay firma.']], styles: { minCellHeight: 20 } }
          ]
        ];
        
        (pdf as any).autoTable({
            startY: currentY,
            body: signatureBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0, valign: 'middle' },
            columnStyles: { 0: { cellWidth: 40 }, 1: { cellWidth: 'auto' }, 2: { cellWidth: 50, halign: 'center' } },
            margin: { left: margin, right: margin },
            didDrawPage: (data: any) => { if (data.pageNumber >= currentPage) { addHeader(pdf); addFooter(pdf); data.cursor.y = headerHeight; currentPage++; } }
        });
        
        const pageCount = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) { pdf.setPage(i); addFooter(pdf); }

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
          <div className="flex flex-wrap gap-2 justify-center">
            {acta.encuestaCompletada ? (
                <Button variant="outline" disabled>
                    <FileText className="mr-2 h-4 w-4" /> Encuesta Completada
                </Button>
            ) : (
                <Button asChild>
                    <Link href={`/encuesta/mantenimiento/${acta.id}`}>
                        <FileText className="mr-2 h-4 w-4" /> Llenar Encuesta de Satisfacción
                    </Link>
                </Button>
            )}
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

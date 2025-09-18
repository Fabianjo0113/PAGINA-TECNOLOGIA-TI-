
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2, FileText, CheckCircle, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { hardwareSoftwareTasksList, conectividadTasksList, capacitacionTasksList, evidenciasTasksList, ComponentesEnum, sanitizeTaskKey } from '@/lib/schema';
import { format } from 'date-fns';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { uploadPdfAndGetUrl } from '@/lib/actions';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

// Extend the UserOptions interface to include didDrawPage
interface MyUserOptions extends UserOptions {
    didDrawPage?: (data: any) => void;
}

const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url || url.trim() === '') return null;
    try {
        if (url.startsWith('data:image')) {
            return url;
        }
        // Use a CORS proxy for external URLs. weserv.nl is a good option.
        const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl);
        if (!response.ok) {
            console.error(`Failed to fetch image: ${response.statusText} for URL: ${url}`);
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

const ActaPdfPreview = ({ acta }: { acta: ActaData & { id: string } }) => {
    const renderTasks = (tasks: string[], taskData: any) => {
        return tasks.map((task) => {
            const taskKey = sanitizeTaskKey(task);
            const aplica = taskData?.[taskKey]?.aplica;
            const noAplica = taskData?.[taskKey]?.noAplica;
            return (
                <tr key={taskKey}>
                    <td className="px-2 py-1 text-xs border-r border-black">{task}</td>
                    <td className="px-2 py-1 text-xs text-center border-r border-black">{aplica ? 'X' : ''}</td>
                    <td className="px-2 py-1 text-xs text-center">{noAplica ? 'X' : ''}</td>
                </tr>
            );
        });
    };

    return (
        <div className="bg-white p-4 max-w-5xl mx-auto border border-gray-300 shadow-lg">
            {/* Header */}
            <div className="w-full">
                <Image src="https://i.ibb.co/DZ4D1TL/ECABEZADO.png" alt="Encabezado" width={1200} height={137} className="w-full h-auto" />
            </div>
            
            {/* Title */}
             <p className="text-center font-bold text-xs bg-gray-100 border-y border-gray-300 py-1">
                FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS
             </p>

            {/* User Info Section */}
            <div className="grid grid-cols-12 gap-0 mt-2 text-[10px]">
                <div className="col-span-5">
                    <table className="w-full border-collapse border border-black">
                        <tbody>
                            <tr>
                                <td rowSpan={2} className="w-[30%] border-r border-black text-center font-bold bg-gray-200 p-0.5">FECHA</td>
                                <td className="w-[23.3%] border-r border-black text-center font-bold bg-gray-200 p-0.5">AÑO</td>
                                <td className="w-[23.3%] border-r border-black text-center font-bold bg-gray-200 p-0.5">MES</td>
                                <td className="w-[23.3%] text-center font-bold bg-gray-200 p-0.5">DIA</td>
                            </tr>
                            <tr className="h-6">
                                <td className="border-r border-black text-center p-0.5">{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), "yyyy") : ''}</td>
                                <td className="border-r border-black text-center p-0.5">{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), "MM") : ''}</td>
                                <td className="text-center p-0.5">{acta.fechaMantenimiento ? format(new Date(acta.fechaMantenimiento), "dd") : ''}</td>
                            </tr>
                            <tr className="h-6">
                                <td className="border-t border-black font-bold bg-gray-200 text-center p-0.5">Semestre</td>
                                <td colSpan={3} className="border-t border-black text-center p-0.5">{acta.semestre}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <div className="col-span-7 pl-1">
                     <table className="w-full border-collapse border border-black">
                        <tbody>
                           <tr className="h-6">
                                <td className="font-bold bg-gray-200 p-0.5 border-r border-black w-[25%]">Nombre de Usuario:</td>
                                <td className="p-0.5 border-r border-black w-[50%]">{acta.nombreUsuario}</td>
                                <td className="font-bold bg-gray-200 p-0.5 border-r border-black w-[10%]">Cédula:</td>
                                <td className="p-0.5 w-[15%]">{acta.cedula}</td>
                           </tr>
                           <tr className="h-6">
                                <td className="font-bold bg-gray-200 p-0.5 border-r border-black">Cargo:</td>
                                <td className="p-0.5 border-r border-black">{acta.cargo}</td>
                                <td className="font-bold bg-gray-200 p-0.5 border-r border-black">Nivel:</td>
                                <td className="p-0.5">{acta.nivel}</td>
                           </tr>
                           <tr className="h-6">
                                <td className="font-bold bg-gray-200 p-0.5 border-r border-black">Sede:</td>
                                <td className="p-0.5 border-r border-black">{acta.sede}</td>
                                <td className="font-bold bg-gray-200 p-0.5 border-r border-black">Piso:</td>
                                <td className="p-0.5">{acta.piso}</td>
                           </tr>
                           <tr className="h-6">
                                <td className="font-bold bg-gray-200 p-0.5 border-r border-black">Teléfono:</td>
                                <td colSpan={3} className="p-0.5">{acta.tel}</td>
                           </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Equipment Section */}
            <div className="mt-2 border border-black text-[10px]">
                <h3 className="font-bold text-center bg-gray-200 p-1 border-b border-black">Datos del Equipo y dispositivos</h3>
                <table className="w-full">
                    <tbody>
                        {(acta.equipos || []).map((eq, index) => (
                            <tr key={index}>
                                <td className="font-bold p-1 border-r border-black w-[15%]">{eq.tipo.replace(/_/g, ' ')}:</td>
                                <td className="p-1 border-r border-black w-[35%]">Modelo: {eq.modelo}</td>
                                <td className="p-1 border-r border-black w-[30%]">Serial: {eq.serial}</td>
                                <td className="p-1 w-[20%]">Placa: {eq.placa}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 <h3 className="font-bold text-center bg-gray-200 p-1 border-t border-black">Componentes</h3>
                 <div className="grid grid-cols-7 gap-1 p-1">
                    {ComponentesEnum.map(c => (
                        <div key={c} className="flex items-center gap-1">
                            <span className="font-semibold">{c}:</span>
                            <span>{acta.componentes?.[c] ? '[X]' : '[ ]'}</span>
                        </div>
                    ))}
                 </div>
                 <h3 className="font-bold bg-gray-200 p-1 border-t border-black">NOVEDAD ENCONTRADA:</h3>
                 <p className="p-1 min-h-[20px] whitespace-pre-wrap">{acta.novedadEncontrada}</p>
            </div>
            
            {/* Task Sections */}
            {[
                { title: "HARDWARE - SOFTWARE", tasks: hardwareSoftwareTasksList, data: acta.hardwareSoftwareTasks },
                { title: "CONECTIVIDAD - DATACENTER", tasks: conectividadTasksList, data: acta.conectividadTasks },
                { title: "CAPACITACION Y ORIENTACION", tasks: capacitacionTasksList, data: acta.capacitacionTasks },
                { title: "EVIDENCIAS", tasks: evidenciasTasksList, data: acta.evidenciasTasks },
            ].map(section => (
                <div key={section.title} className="mt-2 border border-black">
                    <h3 className="font-bold text-center bg-gray-200 p-1 border-b border-black text-xs">{section.title}</h3>
                    <table className="w-full">
                        <thead className="text-xs bg-gray-200">
                            <tr>
                                <th className="p-1 text-left border-r border-black">Descripción</th>
                                <th className="p-1 w-20 border-r border-black">APLICA</th>
                                <th className="p-1 w-20">NO APLICA</th>
                            </tr>
                        </thead>
                        <tbody>{renderTasks(section.tasks, section.data)}</tbody>
                    </table>
                </div>
            ))}

            {/* Observations */}
            <div className="mt-2 border border-black">
                 <h3 className="font-bold text-left bg-gray-200 p-1 border-b border-black text-xs">OBSERVACIONES</h3>
                 <p className="p-1 min-h-[40px] text-xs whitespace-pre-wrap">{acta.observaciones}</p>
            </div>

            {/* Signatures */}
            <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
                <div className="border-t border-black pt-1">
                    {acta.firmaRecibiFirma ? <Image src={acta.firmaRecibiFirma} alt="Firma Recibí" width={200} height={50} className="object-contain mx-auto my-2" /> : <div className="h-[50px] my-2"></div>}
                    <p className="border-t border-black pt-1 text-center">{acta.firmaRecibiNombre}</p>
                    <p className="text-center font-bold">Recibí a conformidad</p>
                </div>
                <div className="border-t border-black pt-1">
                    {acta.firmaEntregaFirma ? <Image src={acta.firmaEntregaFirma} alt="Firma Entrega" width={200} height={50} className="object-contain mx-auto my-2" /> : <div className="h-[50px] my-2"></div>}
                    <p className="border-t border-black pt-1 text-center">{acta.firmaEntregaNombre}</p>
                    <p className="text-center font-bold">Entregué a conformidad</p>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-4 w-full">
                <Image src="https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png" alt="Pie de página" width={1200} height={60} className="w-full h-auto" />
            </div>
        </div>
    );
};


export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
        
        const [headerImgBase64, footerImgBase64, firmaRecibiBase64, firmaEntregaBase64] = await Promise.all([
            fetchImageAsBase64("https://i.ibb.co/DZ4D1TL/ECABEZADO.png"),
            fetchImageAsBase64("https://i.ibb.co/QvCJdFVB/Presentaci-n1we.png"),
            fetchImageAsBase64(acta.firmaRecibiFirma),
            fetchImageAsBase64(acta.firmaEntregaFirma),
        ]);

        let yPos = 15;
        const pageHeight = pdf.internal.pageSize.getHeight();
        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 10;
        let headerHeight = 0;

        const addHeaderAndFooter = (doc: jsPDF) => {
            if (headerImgBase64) {
                const headerProps = doc.getImageProperties(headerImgBase64);
                const headerAspectRatio = headerProps.width / headerProps.height;
                const headerPdfWidth = pageWidth;
                headerHeight = headerPdfWidth / headerAspectRatio;
                doc.addImage(headerImgBase64, 'PNG', 0, 0, headerPdfWidth, headerHeight);
            }
            if (footerImgBase64) {
                const footerProps = doc.getImageProperties(footerImgBase64);
                const footerAspectRatio = footerProps.width / footerProps.height;
                const footerPdfWidth = pageWidth;
                const footerPdfHeight = footerPdfWidth / footerAspectRatio;
                doc.addImage(footerImgBase64, 'PNG', 0, pageHeight - footerPdfHeight, footerPdfWidth, footerPdfHeight);
            }
        };
        
        addHeaderAndFooter(pdf);

        yPos = headerHeight > 0 ? headerHeight + 2 : 15;

        const titleText = "FOR-TIC-02 FORMATO CHECKLIST DE MANTENIMIENTOS PREVENTIVOS";
        pdf.setFontSize(8).setFont('helvetica', 'bold');
        pdf.setTextColor(0, 51, 102);
        const titleWidth = pdf.getStringUnitWidth(titleText) * pdf.getFontSize() / pdf.internal.scaleFactor;
        const titleX = (pageWidth - titleWidth) / 2;
        pdf.text(titleText, titleX, yPos);
        yPos += 5;
        pdf.setTextColor(0, 0, 0);
        
        const date = acta.fechaMantenimiento ? new Date(acta.fechaMantenimiento) : new Date();
        const year = format(date, "yyyy");
        const month = format(date, "MM");
        const day = format(date, "dd");

        const leftTableWidth = pageWidth * 0.35 - margin;
        const rightTableWidth = pageWidth * 0.65 - margin - 2;

        (pdf as any).autoTable({
          startY: yPos,
          body: [
            [{ content: 'FECHA', rowSpan: 2, styles: { fontStyle: 'bold', halign: 'center', valign: 'middle', fillColor: '#e2e8f0' } }, { content: 'AÑO', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#e2e8f0' } }, { content: 'MES', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#e2e8f0' } }, { content: 'DIA', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#e2e8f0' } }],
            [{ content: year, styles: { halign: 'center' } }, { content: month, styles: { halign: 'center' } }, { content: day, styles: { halign: 'center' } }],
            [{ content: 'Semestre', styles: { fontStyle: 'bold', halign: 'center', fillColor: '#e2e8f0' } }, { content: acta.semestre || '', colSpan: 3, styles: { halign: 'center' } }]
          ],
          theme: 'grid',
          styles: { cellPadding: 0.5, fontSize: 7, lineWidth: 0.1, lineColor: 0 },
          margin: { left: margin },
          tableWidth: leftTableWidth
        });

        (pdf as any).autoTable({
          startY: yPos,
          body: [
            [{ content: 'Nombre de Usuario:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0'} }, { content: acta.nombreUsuario || '', colSpan: 2 }, { content: 'Cédula:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.cedula || '' }],
            [{ content: 'Cargo:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.cargo || '', colSpan: 2 }, { content: 'Nivel:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.nivel || '' }],
            [{ content: 'Sede:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.sede || '', styles: {} }, { content: 'Piso:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.piso || '', colSpan: 2 }],
            [{ content: 'Teléfono:', styles: { fontStyle: 'bold', fillColor: '#e2e8f0' } }, { content: acta.tel || '', colSpan: 4 }],
          ],
          theme: 'grid',
          styles: { cellPadding: 0.5, fontSize: 7, lineWidth: 0.1, lineColor: 0 },
          columnStyles: { 0: { cellWidth: 30 }, 2: {cellWidth: 15} },
          margin: { left: margin + leftTableWidth + 2 },
          tableWidth: rightTableWidth
        });

        yPos = (pdf as any).lastAutoTable.finalY + 2;
        
        const equiposBody = (acta.equipos || []).map(eq => [
            { content: eq.tipo.replace(/_/g, ' ') + ':', styles: { fontStyle: 'bold' } },
            `Modelo: ${eq.modelo || ''}`,
            `Serial: ${eq.serial || ''}`,
            `Placa: ${eq.placa || ''}`,
        ]);
        
        const componentesCells = ComponentesEnum.map(c => (
            `${c} ${acta.componentes?.[c] ? '[X]' : '[ ]'}`
        ));

        const combinedTableBody = [
            ...equiposBody,
            [{ content: 'Componentes', colSpan: 4, styles: { fillColor: [220, 220, 220], fontStyle: 'bold' } }],
            [{ content: componentesCells.join('    '), colSpan: 4, styles: { cellPadding: 2, fontSize: 8 } }],
            [{ content: 'NOVEDAD ENCONTRADA:', styles: { fontStyle: 'bold', fillColor: [220, 220, 220] } }, { content: acta.novedadEncontrada || '', colSpan: 3 }]
        ];

        (pdf as any).autoTable({
            startY: yPos,
            head: [[{ content: 'Datos del Equipo y dispositivos', colSpan: 4, styles: { halign: 'center', fillColor: [220, 220, 220], textColor: 0, fontStyle: 'bold' } }]],
            body: combinedTableBody,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
            margin: { left: margin, right: margin }
        });
        yPos = (pdf as any).lastAutoTable.finalY + 2;


        const renderTaskTable = (title: string, taskList: string[], taskData: any) => {
            const headStyles = { halign: 'center' as const, fillColor: [51, 51, 51], textColor: '#FFFFFF', fontStyle: 'bold' as const, fontSize: 8 };
            if (yPos > pageHeight - 60) {
                pdf.addPage();
                addHeaderAndFooter(pdf);
                yPos = headerHeight + 5;
            }
            (pdf as any).autoTable({
                startY: yPos,
                head: [
                  [{ content: title, colSpan: 3, styles: headStyles }],
                  [{ content: 'Descripción', styles: headStyles }, { content: 'APLICA', styles: headStyles }, { content: 'NO APLICA', styles: headStyles }]
                ],
                body: taskList.map(task => {
                    const taskKey = sanitizeTaskKey(task);
                    const aplica = taskData?.[taskKey]?.aplica ? 'X' : '';
                    const noAplica = taskData?.[taskKey]?.noAplica ? 'X' : '';
                    return [task, { content: aplica, styles: { halign: 'center' } }, { content: noAplica, styles: { halign: 'center' } }];
                }),
                theme: 'grid',
                styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 },
                columnStyles: { 1: { cellWidth: 20 }, 2: { cellWidth: 20 } },
                margin: { left: margin, right: margin }
            });
            yPos = (pdf as any).lastAutoTable.finalY + 2;
        };
        
        renderTaskTable('HARDWARE - SOFTWARE', hardwareSoftwareTasksList, acta.hardwareSoftwareTasks);
        renderTaskTable('CONECTIVIDAD - DATACENTER', conectividadTasksList, acta.conectividadTasks);
        renderTaskTable('CAPACITACION Y ORIENTACION', capacitacionTasksList, acta.capacitacionTasks);
        renderTaskTable('EVIDENCIAS', evidenciasTasksList, acta.evidenciasTasks);
        
        if (yPos > pageHeight - 60) { pdf.addPage(); addHeaderAndFooter(pdf); yPos = headerHeight + 5; }

        (pdf as any).autoTable({
            startY: yPos,
            head: [[{ content: "OBSERVACIONES", styles: { fillColor: [51, 51, 51], textColor: '#FFFFFF', fontStyle: 'bold' } }]],
            body: [[{ content: acta.observaciones || '', styles: { minCellHeight: 20 } }]],
            theme: 'grid', styles: { fontSize: 8, cellPadding: 1, lineWidth: 0.1, lineColor: 0 }, margin: { left: margin, right: margin }
        });
        yPos = (pdf as any).lastAutoTable.finalY + 20;
        
        if (yPos > pageHeight - 70) { pdf.addPage(); addHeaderAndFooter(pdf); yPos = headerHeight + 5; }
        
        const signatureTableY = yPos;
        (pdf as any).autoTable({
            startY: signatureTableY,
            body: [
              [
                { content: `______________________________\n${acta.firmaRecibiNombre || ''}\nRecibí a conformidad`, styles: { halign: 'center', valign: 'bottom' } },
                { content: `______________________________\n${acta.firmaEntregaNombre || ''}\nEntregué a conformidad`, styles: { halign: 'center', valign: 'bottom' } }
              ],
            ],
            theme: 'plain',
            styles: { fontSize: 8, cellPadding: 1 },
            margin: { left: margin, right: margin },
        });

        const signatureYPos = (pdf as any).lastAutoTable.finalY - 25;
        
        if (firmaRecibiBase64) {
          try {
            pdf.addImage(firmaRecibiBase64, 'PNG', margin + 25, signatureYPos, 50, 15);
          } catch(e) { console.error("Error adding firmaRecibi image", e); }
        }
        if (firmaEntregaBase64) {
          try {
            pdf.addImage(firmaEntregaBase64, 'PNG', pageWidth / 2 + 15, signatureYPos, 50, 15);
          } catch(e) { console.error("Error adding firmaEntrega image", e); }
        }

        const totalPages = pdf.internal.getNumberOfPages();
        for (let i = 1; i <= totalPages; i++) {
          pdf.setPage(i);
          if(i > 1) addHeaderAndFooter(pdf);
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
          </div>
        </div>
      </div>
      <div id="acta-form-card">
        <ActaPdfPreview acta={acta} />
      </div>
    </div>
  );
}

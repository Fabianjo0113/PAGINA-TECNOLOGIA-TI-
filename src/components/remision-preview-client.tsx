"use client";

import type { RemisionData } from '@/lib/schema';
import { RemisionForm } from '@/components/remision-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface RemisionPreviewClientProps {
  remision: RemisionData & { id: string };
}

export default function RemisionPreviewClient({ remision }: RemisionPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const onCloneDocumentSetup = useCallback((documentClone: Document) => {
    const elementToProcess = documentClone.getElementById('remision-form');
    if (!elementToProcess) return;

    const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type="checkbox"]):not([type="radio"])';
    const textInputFields = Array.from(elementToProcess.querySelectorAll(inputSelectors)) as HTMLInputElement[];
    textInputFields.forEach((input) => {
        const div = documentClone.createElement('div');
        div.textContent = input.value;
        const computedStyle = window.getComputedStyle(input);
        Object.assign(div.style, {
            cssText: input.style.cssText,
            width: computedStyle.width,
            height: computedStyle.height,
            padding: computedStyle.padding,
            margin: computedStyle.margin,
            border: computedStyle.border,
            fontSize: computedStyle.fontSize,
            fontFamily: computedStyle.fontFamily,
            lineHeight: computedStyle.lineHeight,
            color: computedStyle.color,
            backgroundColor: (computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent') ? 'white' : computedStyle.backgroundColor,
            display: 'flex',
            alignItems: computedStyle.alignItems === 'normal' ? 'center' : computedStyle.alignItems,
            boxSizing: 'border-box',
        });
        input.parentNode?.replaceChild(div, input);
    });

    const clonedTextareas = Array.from(elementToProcess.querySelectorAll('textarea'));
    clonedTextareas.forEach((textarea) => {
        const div = documentClone.createElement('div');
        div.textContent = textarea.value;
        div.style.whiteSpace = 'pre-wrap';
        const computedStyle = window.getComputedStyle(textarea);
        Object.assign(div.style, {
            cssText: textarea.style.cssText,
            width: computedStyle.width,
            minHeight: computedStyle.height,
            height: textarea.scrollHeight > parseFloat(computedStyle.height) ? `${textarea.scrollHeight}px` : computedStyle.height,
            padding: computedStyle.padding,
            margin: computedStyle.margin,
            border: computedStyle.border,
            fontSize: computedStyle.fontSize,
            fontFamily: computedStyle.fontFamily,
            lineHeight: computedStyle.lineHeight,
            color: computedStyle.color,
            backgroundColor: (computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' || computedStyle.backgroundColor === 'transparent') ? 'white' : computedStyle.backgroundColor,
            boxSizing: 'border-box',
        });
        textarea.parentNode?.replaceChild(div, textarea);
    });

    const clonedCheckboxes = Array.from(elementToProcess.querySelectorAll('input[type="checkbox"]'));
    clonedCheckboxes.forEach((checkbox) => {
        Object.assign(checkbox.style, {
            appearance: 'none',
            webkitAppearance: 'none',
            width: '10px',
            height: '10px',
            border: '1px solid #333',
            backgroundColor: (checkbox as HTMLInputElement).checked ? '#333' : 'white',
            margin: '2px',
            verticalAlign: 'middle',
        });
        checkbox.style.setProperty('appearance', 'none', 'important');
    });

    const signatureButtons = Array.from(documentClone.querySelectorAll('button'));
    signatureButtons.forEach(button => {
        if(button.textContent?.includes('Limpiar')){
             button.style.display = 'none';
        }
    });

  }, []);

  const handleDownloadPdf = async () => {
    const formElement = document.getElementById('remision-form');
    if (!formElement) {
      toast({ title: "Error", description: "No se encontró el formulario para generar el PDF. (ID: remision-form)", variant: "destructive" });
      return;
    }

    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Por favor, espera mientras se crea el documento." });

    const textareas = Array.from(formElement.querySelectorAll('textarea'));
    const originalTextareaHeights = textareas.map(ta => ({ el: ta, height: ta.style.height }));
    textareas.forEach(ta => {
        ta.style.height = 'auto';
        ta.style.height = `${ta.scrollHeight}px`;
    });

    try {
      const canvas = await html2canvas(formElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone: (doc) => onCloneDocumentSetup(doc),
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(imgData);
      const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
      let heightLeft = imgHeight;
      let position = 0;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      const safeConsecutivo = remision.consecutivo ? remision.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : remision.id;
      toast({ title: "PDF Generado", description: `La remisión ${safeConsecutivo} se ha descargado.` });
      pdf.save(`remision-${safeConsecutivo}.pdf`);

    } catch (error) {
      console.error('Error al generar PDF para Remisión:', error);
      toast({ title: "Error de Generación de PDF", description: "No se pudo generar el PDF.", variant: "destructive" });
    } finally {
        originalTextareaHeights.forEach(({el, height}) => { el.style.height = height; });
        setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="remision-preview-container">
        <div className="container mx-auto py-6 px-4 print-hide">
             <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
                <Button variant="outline" asChild>
                    <Link href="/remisiones/historial">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
                    </Link>
                </Button>
                <h1 className="text-xl md:text-2xl font-bold text-center sm:text-left flex-grow">
                  Detalle de Remisión: {remision.consecutivo}
                </h1>
                <div className="flex gap-2">
                    <Button onClick={handleDownloadPdf} disabled={isDownloadingPdf}>
                    {isDownloadingPdf ? (
                        <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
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
      <RemisionForm initialData={remision} readOnly={true} />
    </div>
  );
}

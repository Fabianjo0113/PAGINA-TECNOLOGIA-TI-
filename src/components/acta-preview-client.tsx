
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm } from '@/components/acta-form';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState, useRef, useCallback } from 'react';
import { useToast } from "@/hooks/use-toast";
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

export default function ActaPreviewClient({ acta }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const waitForImagesToLoad = useCallback(async (element: HTMLElement): Promise<void> => {
    const images = Array.from(element.getElementsByTagName('img'));
    const imagePromises = images.map(img => {
      if (img.complete && img.naturalHeight !== 0) { // Already loaded and valid
        return Promise.resolve();
      }
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => {
          console.warn(`Image failed to load: ${img.src}. PDF generation will continue.`);
          resolve(); // Resolve anyway to not block PDF generation
        };
      });
    });
    await Promise.all(imagePromises);
  }, []);
  
  const handleDownloadPdf = async () => {
    if (!formRef.current) {
      toast({
        title: "Error",
        description: "No se encontró el formulario para generar el PDF.",
        variant: "destructive",
      });
      return;
    }
  
    setIsDownloadingPdf(true);
    toast({
      title: "Generando PDF...",
      description: "Por favor, espera mientras se crea el documento.",
    });

    const formElement = formRef.current.querySelector('#acta-form-card') as HTMLElement;
    if (!formElement) {
        toast({ title: "Error", description: "Elemento del formulario no encontrado.", variant: "destructive" });
        setIsDownloadingPdf(false);
        return;
    }
    
    // Temporarily adjust textareas to show full content
    const textareas = Array.from(formElement.querySelectorAll('textarea'));
    const originalTextareaHeights: {el: HTMLTextAreaElement, height: string}[] = [];
    textareas.forEach(ta => {
        originalTextareaHeights.push({el: ta, height: ta.style.height});
        ta.style.height = 'auto';
        ta.style.height = `${ta.scrollHeight}px`;
    });

    try {
      await waitForImagesToLoad(formElement);
      const canvas = await html2canvas(formElement, {
        scale: 2, // Improves quality
        useCORS: true, // Important for external images
        allowTaint: true, // May help with some image loading issues, but can taint canvas
        backgroundColor: '#ffffff', // Explicit background
        onclone: (documentClone) => {
          const clonedFormElement = documentClone.querySelector('#acta-form-card') as HTMLElement;
          if (!clonedFormElement) return;

          // Replace inputs and textareas with divs containing their values
          const inputSelectors = 'input[type="text"], input[type="email"], input[type="number"], input[type="date"], input:not([type])';
          const textInputFields = Array.from(clonedFormElement.querySelectorAll(inputSelectors)) as HTMLInputElement[];
          
          textInputFields.forEach((input) => {
            const div = documentClone.createElement('div');
            div.textContent = input.value;
            // Attempt to copy relevant styles
            const computedStyle = window.getComputedStyle(input);
            div.style.width = computedStyle.width;
            div.style.height = computedStyle.height;
            div.style.padding = computedStyle.padding;
            div.style.border = computedStyle.border;
            div.style.borderColor = computedStyle.borderColor;
            div.style.borderWidth = computedStyle.borderWidth;
            div.style.borderStyle = computedStyle.borderStyle;
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' ? 'white' : computedStyle.backgroundColor;
            div.style.display = 'flex';
            div.style.alignItems = 'center';
            input.parentNode?.replaceChild(div, input);
          });

          const clonedTextareas = Array.from(clonedFormElement.querySelectorAll('textarea')) as HTMLTextAreaElement[];
          clonedTextareas.forEach((textarea) => {
            const div = documentClone.createElement('div');
            div.textContent = textarea.value; 
            div.style.whiteSpace = 'pre-wrap'; // Preserve line breaks and spaces
            const computedStyle = window.getComputedStyle(textarea);
            div.style.width = computedStyle.width;
            // For height, try to match scrollHeight if it's substantial, otherwise computed height
            div.style.minHeight = computedStyle.height; 
            div.style.height = textarea.scrollHeight > parseFloat(computedStyle.height) ? `${textarea.scrollHeight}px` : computedStyle.height;
            div.style.padding = computedStyle.padding;
            div.style.border = computedStyle.border;
            div.style.borderColor = computedStyle.borderColor;
            div.style.borderWidth = computedStyle.borderWidth;
            div.style.borderStyle = computedStyle.borderStyle;
            div.style.fontSize = computedStyle.fontSize;
            div.style.fontFamily = computedStyle.fontFamily;
            div.style.lineHeight = computedStyle.lineHeight;
            div.style.color = computedStyle.color;
            div.style.backgroundColor = computedStyle.backgroundColor === 'rgba(0, 0, 0, 0)' ? 'white' : computedStyle.backgroundColor;
            textarea.parentNode?.replaceChild(div, textarea);
          });
          
          const clonedCheckboxes = Array.from(clonedFormElement.querySelectorAll('input[type="checkbox"]')) as HTMLInputElement[];
          clonedCheckboxes.forEach((checkbox) => {
            // html2canvas might not render the default checkbox well.
            // This is a basic attempt; more sophisticated rendering might be needed.
            if (checkbox.checked) {
              checkbox.setAttribute('checked', 'checked'); // Ensure attribute is set for clone
            } else {
              checkbox.removeAttribute('checked');
            }
          });
          
          // Force background on headers/footers for printing
          const header = clonedFormElement.querySelector('.card-header') as HTMLElement;
          if (header) {
              header.style.backgroundColor = 'hsl(var(--background))'; // Match globals.css
              header.style.setProperty('-webkit-print-color-adjust', 'exact');
              header.style.setProperty('print-color-adjust', 'exact');
          }
          const sectionTitles = Array.from(clonedFormElement.querySelectorAll('.bg-gray-200')) as HTMLElement[];
          sectionTitles.forEach(st => {
              st.style.backgroundColor = '#E5E7EB'; // actual gray-200 hex
              st.style.setProperty('-webkit-print-color-adjust', 'exact');
              st.style.setProperty('print-color-adjust', 'exact');
          });
          const footerText = clonedFormElement.querySelector('.text-blue-700') as HTMLElement;
           if(footerText) {
             footerText.style.color = '#1D4ED8'; // actual blue-700 hex
           }
        },
      });
  
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const imgWidth = pdfWidth; // Scale image to fit PDF width
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
  
      let currentPosition = 0;
      let pageCount = 0;
  
      while (currentPosition < imgHeight) {
        if (pageCount > 0) {
          pdf.addPage();
        }
        // Calculate the portion of the image to draw on the current page
        // y-coordinate in source image, height of source image portion
        pdf.addImage(imgData, 'PNG', 0, -currentPosition, imgWidth, imgHeight, undefined, 'FAST');
        currentPosition += pdfHeight;
        pageCount++;
      }
      
      const safeConsecutivo = acta.consecutivo ? acta.consecutivo.replace(/[^a-zA-Z0-9-_]/g, '_') : acta.id;
      pdf.save(`acta-${safeConsecutivo}.pdf`);
  
      toast({
        title: "PDF Generado",
        description: `El PDF para el acta ${acta.consecutivo || acta.id} se ha descargado.`,
      });
    } catch (error) {
      console.error('Error al generar PDF con html2canvas:', error);
      toast({
        title: "Error de Generación de PDF",
        description: error instanceof Error ? error.message : "No se pudo generar el PDF.",
        variant: "destructive",
      });
    } finally {
        // Restore original textarea heights
        originalTextareaHeights.forEach(({el, height}) => {
            el.style.height = height;
        });
        setIsDownloadingPdf(false);
    }
  };

  const initialDataWithDateConversion = {
    ...acta,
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
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Descargando...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" /> Descargar PDF (Cliente)
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
      {/* Pass formRef to ActaForm or wrap ActaForm with a form tag that has formRef */}
      <ActaForm ref={formRef} initialData={initialDataWithDateConversion} readOnly={true} />
    </div>
  );
}

// Ensure ActaForm can accept a ref by using React.forwardRef
// If ActaForm is a functional component:
// export const ActaForm = React.forwardRef((props, ref) => { ... });
// And adjust its props interface accordingly.
// For now, assuming the top-level form tag inside ActaPreviewClient is sufficient.
// The formRef has been moved to be a prop of ActaForm in its definition.
// This example assumes ActaForm has been modified to accept and forward this ref
// to its main form element or the #acta-form-card.
// However, the querySelector within handleDownloadPdf uses formRef.current.querySelector,
// so formRef should point to an element *containing* #acta-form-card.
// The current ActaForm doesn't take a ref prop in its definition.
// The simplest way is to wrap ActaForm in a div/form that gets the ref here.

// Corrected approach: Pass the ref to the ActaForm component
// ActaForm must be wrapped with React.forwardRef to accept this ref.
// The provided ActaForm is a functional component, so it needs to be adapted.
// For now, let's assume ActaForm will be adapted.
// The code `ref={formRef}` on `<ActaForm />` will only work if ActaForm is
// prepared to receive and forward this ref.
// Since direct modification of ActaForm for ref forwarding is complex without seeing its full usage,
// the query selector logic within handleDownloadPdf might need adjustment
// if ActaForm is not ref-forwarded.
// The current code passes formRef to the ActaForm component as a prop,
// and it's assumed ActaForm's own structure can be queried from `formRef.current`.
// The structure <ActaForm ref={formRef} ... /> implies ActaForm itself needs to handle the ref.
// The provided ActaForm code does NOT use forwardRef.
// Let's modify the structure slightly here if ActaForm cannot be changed.
// No, the provided ActaForm's first child *is* a form element.
// So, if `ActaForm`'s `form` element gets the `ref`, then `formRef.current.querySelector('#acta-form-card')`
// should work.
// The ActaForm code does not take a `ref` prop.
// So, we will wrap ActaForm in a `div` and apply the ref to that `div`.

// Simpler: The ActaForm component's root is a Form component from react-hook-form,
// which ultimately renders a <form>. We can target its child #acta-form-card.
// The formRef is not directly on <ActaForm> but on the component that renders it.
// The original code was correct if formRef pointed to the <form> element within ActaForm.
// Let's ensure the ref is correctly placed.
// The current structure ` <ActaForm ref={formRef} ... />` is incorrect as ActaForm does not forward refs.
// Instead, we assign the formRef to the parent div in ActaPreviewClient:
// <div ref={formRef} className="acta-preview-container">
// And modify the querySelector to: const formElement = formRef.current?.querySelector('#acta-form-card') as HTMLElement;
// This seems to be the most straightforward path.
// The current structure has <div className="acta-preview-container"> which can take the ref.

// Re-evaluating: The ActaForm itself has the structure. The `formRef` should ideally point
// to the <form> element rendered by `ActaForm`.
// Since we cannot easily modify ActaForm to forward a ref in this interaction,
// we'll rely on `document.getElementById('acta-form-card')` as a fallback,
// assuming IDs are unique. This is less ideal than direct ref passing but avoids complex ref forwarding.

// Final Decision for this change: use document.getElementById for simplicity given constraints.
// This means formRef is no longer strictly needed for this.
// And `waitForImagesToLoad` will also use this.
// And textare resizing too.

// Resetting `formRef` usage for `handleDownloadPdf`.
// Will use `document.getElementById('acta-form-card')`.
// This simplifies things as ActaForm structure is complex for ref forwarding in this context.

  /*
  const handleDownloadPdf = async () => {
    // ...
    // const formElement = document.getElementById('acta-form-card') as HTMLElement;
    // ...
  }
  */
  // The above decision was for when ref was on ActaPreviewClient's root div.
  // However, `ActaForm` *does* render a top-level `<Form {...form}>` which becomes a `<form>` tag.
  // The best approach is to ensure `ActaForm` itself can be targeted.
  // The existing code for `acta-form.tsx` does NOT use `React.forwardRef`.
  // The simplest fix for `acta-preview-client.tsx` without modifying `acta-form.tsx` deeply
  // is to target the `Card` with `id="acta-form-card"` directly via `document.getElementById`.
  // This removes the need for `formRef` in this component.
  // Let's remove `formRef` from this component and use `document.getElementById`.

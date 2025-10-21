
"use client";

import type { ActaData } from '@/lib/schema';
import { ActaForm2 } from '@/components/acta-form-2'; // Assuming acta-form-2 is the desired preview
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';
import { uploadPdfAndGetUrl } from '@/lib/actions';

interface ActaPreviewClientProps {
  acta: ActaData & { id: string };
}

// Helper to fetch and convert images to Base64
const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url || !url.startsWith('data:image')) return url; // Already base64 or invalid
    try {
        const response = await fetch(url);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (error) {
        console.error("Error fetching or converting image:", error);
        return null;
    }
};

export default function ActaPreviewClient({ acta: serializableActa }: ActaPreviewClientProps) {
  const { toast } = useToast();
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // Deserialize date strings back to Date objects for form compatibility
  const acta: ActaData & { id: string } = {
    ...serializableActa,
    fechaCreacion: serializableActa.fechaCreacion ? new Date(serializableActa.fechaCreacion) : undefined,
    fechaMantenimiento: serializableActa.fechaMantenimiento ? new Date(serializableActa.fechaMantenimiento) : undefined,
  };


  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    toast({ title: "Generando PDF...", description: "Esto puede tardar un momento." });

    try {
        const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'letter' });
        
        // This is a simplified placeholder for the PDF generation.
        // The full, complex logic would be implemented here based on the ActaForm2 structure.
        pdf.text(`Acta de Mantenimiento: ${acta.consecutivo}`, 10, 10);
        pdf.text(`Usuario: ${acta.nombreUsuario}`, 10, 20);
        pdf.text(`Fecha: ${acta.fechaMantenimiento ? format(acta.fechaMantenimiento, 'dd/MM/yyyy') : 'N/A'}`, 10, 30);
        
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
      {/* The form is now directly rendered with the data it receives */}
      <ActaForm2 initialData={acta} readOnly={true} />
    </div>
  );
}

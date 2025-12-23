
"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, ArrowLeft, Loader2, Printer } from 'lucide-react';
import type { ViaticosData } from '@/lib/schema';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import Link from 'next/link';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { UserOptions } from 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Packer } from 'docx';
import { saveAs } from 'file-saver';
import DynamicViaticosPDFDownloader from './dynamic-viaticos-pdf-downloader';

interface ViaticoDetailHeaderProps {
  viatico: ViaticosData & { id: string };
  onActionSuccess?: () => void;
}


export function ViaticoDetailHeader({ viatico, onActionSuccess }: ViaticoDetailHeaderProps) {
  
  return (
    <>
      <div className="flex justify-between items-center mb-6 print-hide">
        <Button asChild variant="outline">
          <Link href="/financiera/viaticos/historial">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
          </Link>
        </Button>
        <DynamicViaticosPDFDownloader viatico={viatico} />
      </div>
      <Card className="print-hide">
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <CardTitle>Solicitud de Viático #{viatico.consecutivo}</CardTitle>
              <CardDescription>
                Solicitado por: {viatico.nombreTrabajador}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
           <ViaticoStatusActions viaticoId={viatico.id} currentStatus={viatico.status || 'Pendiente'} onActionSuccess={onActionSuccess} />
        </CardContent>
      </Card>
    </>
  );
}


"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Printer, ArrowLeft } from 'lucide-react';
import type { PrestamoEquipoData } from '@/lib/schema';
import { PrestamoStatusActions } from '@/components/prestamo-status-actions';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface PrestamoDetailHeaderProps {
  prestamo: PrestamoEquipoData & { id: string };
}

export function PrestamoDetailHeader({ prestamo }: PrestamoDetailHeaderProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <div className="flex justify-between items-center mb-6 print-hide">
        <Button asChild variant="outline">
          <Link href="/prestamos/historial">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
          </Link>
        </Button>
        <Button onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> Imprimir</Button>
      </div>
      <Card className="print-hide">
        <CardHeader>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <CardTitle>Solicitud de Préstamo #{prestamo.consecutivo}</CardTitle>
              <CardDescription>
                Solicitado por: {prestamo.solicitanteNombre}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
           <PrestamoStatusActions prestamoId={prestamo.id} currentStatus={prestamo.status} />
        </CardContent>
      </Card>
    </>
  );
}

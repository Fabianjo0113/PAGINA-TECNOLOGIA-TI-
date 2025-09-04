
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import type { ViaticosData } from '@/lib/schema';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';

interface ViaticoDetailHeaderProps {
  viatico: ViaticosData & { id: string };
}

export function ViaticoDetailHeader({ viatico }: ViaticoDetailHeaderProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
          <div>
            <CardTitle>Solicitud de Viático #{viatico.consecutivo}</CardTitle>
            <CardDescription>
              Solicitado por: {viatico.nombreTrabajador}
            </CardDescription>
          </div>
          <Button onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> Imprimir</Button>
        </div>
      </CardHeader>
      <CardContent>
        <ViaticoStatusActions viaticoId={viatico.id} currentStatus={viatico.status || 'Pendiente'} />
      </CardContent>
    </Card>
  );
}

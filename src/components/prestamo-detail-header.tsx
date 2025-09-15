
"use client";

import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import type { PrestamoEquipoData } from '@/lib/schema';
import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface PrestamoDetailHeaderProps {
  prestamo: PrestamoEquipoData & { id: string };
}

export function PrestamoDetailHeader({ prestamo }: PrestamoDetailHeaderProps) {
  
  return (
      <div className="flex justify-between items-center">
        <div>
            <h1 className="text-2xl font-bold">Detalle de Préstamo #{prestamo.consecutivo}</h1>
            <p className="text-sm text-muted-foreground">Solicitado el {prestamo.fechaSolicitud ? format(new Date(prestamo.fechaSolicitud), "dd 'de' MMMM, yyyy", { locale: es }) : 'N/A'}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/prestamos/historial">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Historial
          </Link>
        </Button>
      </div>
  );
}

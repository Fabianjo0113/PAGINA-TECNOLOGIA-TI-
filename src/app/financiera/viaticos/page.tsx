

"use client";

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ViaticosForm } from '@/components/viaticos-form';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';

function ViaticosPageContent() {
  const searchParams = useSearchParams();
  const ambito = searchParams.get('ambito') as 'regional' | 'interregional' | undefined;
  const aplicaHotel = searchParams.get('aplicaHotel') === 'true';
  const aplicaAlimentacion = searchParams.get('aplicaAlimentacion') === 'true';
  const municipioOrigen = searchParams.get('municipioOrigen');

  return (
    <div className="space-y-6">
        <PageHeader
            title="Nueva Solicitud de Viáticos"
            description="Sigue los pasos para completar tu solicitud."
        />
        <ViaticosForm
            ambito={ambito}
            aplicaHotel={aplicaHotel}
            aplicaAlimentacion={aplicaAlimentacion}
            municipioOrigen={municipioOrigen}
        />
    </div>
  );
}

export default function ViaticosPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center h-96"><Loader2 className="h-8 w-8 animate-spin"/></div>}>
            <ViaticosPageContent />
        </Suspense>
    );
}

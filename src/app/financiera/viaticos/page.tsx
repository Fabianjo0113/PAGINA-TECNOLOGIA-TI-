

"use client";

import React, { Suspense } from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';

function ViaticosPageContent() {
  return (
    <div className="space-y-6">
        <PageHeader
            title="Nueva Solicitud de Viáticos"
            description="Sigue los pasos para completar tu solicitud."
        />
        <ViaticosForm />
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


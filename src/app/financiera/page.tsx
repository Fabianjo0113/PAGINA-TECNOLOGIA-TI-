
"use client";

import React from 'react';
import { ViaticosForm } from '@/components/viaticos-form';
import { PageHeader } from '@/components/page-header';

export default function FinancieraPage() {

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

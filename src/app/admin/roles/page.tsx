
"use client";

import { PageHeader } from '@/components/page-header';
import { RolesMatrix } from '@/components/admin/roles-matrix';

export default function RolesManagementPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Gestión de Roles y Permisos"
                description="Visualiza y edita qué roles tienen acceso a cada módulo del portal."
            />
            <RolesMatrix />
        </div>
    );
}

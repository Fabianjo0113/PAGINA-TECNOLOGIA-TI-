
"use client";

import { useState, useEffect } from 'react';
import { findInventarioById, updateInventarioEquipo } from '@/lib/actions/inventory';
import { InventarioForm } from '@/components/inventario-form';
import type { InventarioEquipoData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';

function EditInventarioPageComponent() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const id = params.id;
    const { user } = useAuth();

    const [initialData, setInitialData] = useState<InventarioEquipoData | null>(null);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        async function fetchEquipment() {
            if (!id) return;
            const equipment = await findInventarioById(id);
            if (!equipment) {
                toast({
                    title: "Equipo no encontrado",
                    description: "El equipo que intentas editar no existe o no se pudo encontrar.",
                    variant: "destructive",
                });
                router.replace('/inventario');
                return;
            } else {
                setInitialData(equipment);
            }
            setLoadingData(false);
        }
        fetchEquipment();
    }, [id, router, toast]);
    
    const handleSave = async (data: InventarioEquipoData) => {
        if (!id || !user) return;
        const result = await updateInventarioEquipo(id, data, user.uid);
        if (result.success) {
             toast({
                title: "Equipo Actualizado",
                description: "La información del equipo ha sido actualizada correctamente.",
            });
            router.push('/inventario');
        } else {
             toast({
                title: "Error al Actualizar",
                description: result.error || 'Ocurrió un error inesperado.',
                variant: "destructive",
            });
        }
    };

    if (loadingData || !initialData) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        );
    }
    
    return (
        <div className="space-y-6">
            <PageHeader
                title={`Editando: ${initialData.nombreEquipo || 'Equipo sin nombre'}`}
                description="Modifica los detalles del equipo seleccionado en el inventario."
            />
            <InventarioForm
                initialData={initialData}
                onSuccess={handleSave}
                onCancel={() => router.back()}
                userId={user?.uid}
            />
        </div>
    );
}

export default function EditInventarioPage() {
    return (
        <AppShell>
            <EditInventarioPageComponent />
        </AppShell>
    );
}


"use client";

import { useState, useEffect } from 'react';
import { getInventarioEquipos, updateInventarioEquipo, findInventarioById } from '@/lib/actions';
import { InventarioForm } from '@/components/inventario-form';
import type { InventarioEquipoData } from '@/lib/schema';
import { useToast } from "@/hooks/use-toast";
import { useRouter, useParams, notFound } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/page-header';

export default function EditInventarioPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const id = params.id;

    const [isLoading, setIsLoading] = useState(false);
    const [initialData, setInitialData] = useState<InventarioEquipoData | null>(null);
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        async function fetchEquipment() {
            if (!id) return;
            const equipment = await findInventarioById(id);
            if (!equipment) {
                notFound();
            } else {
                setInitialData(equipment);
            }
            setLoadingData(false);
        }
        fetchEquipment();
    }, [id]);

    const handleSuccess = () => {
        toast({
            title: "Equipo Actualizado",
            description: "La información del equipo ha sido actualizada correctamente.",
        });
        router.push('/inventario');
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
                onSuccess={handleSuccess}
            />
        </div>
    );
}

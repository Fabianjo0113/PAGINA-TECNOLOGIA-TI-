
"use client";

import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { FilePlus } from "lucide-react";

export default function SolicitudBodegaPage() {
    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader 
                    title="Nueva Solicitud de Bodega"
                    description="Busca y añade los artículos que necesitas de la bodega administrativa."
                />
                <Card>
                    <CardContent className="pt-6 text-center text-muted-foreground">
                        <FilePlus className="mx-auto h-12 w-12" />
                        <p className="mt-4 font-semibold">En Construcción</p>
                        <p className="text-sm">Esta sección te permitirá crear y enviar solicitudes de artículos de la bodega.</p>
                    </CardContent>
                </Card>
            </div>
        </AppShell>
    )
}

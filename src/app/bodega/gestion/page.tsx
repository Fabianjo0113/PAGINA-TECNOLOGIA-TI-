
"use client";

import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Wrench } from "lucide-react";

export default function GestionBodegaPage() {
    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader 
                    title="Gestión de Solicitudes de Bodega"
                    description="Aprueba, modifica o rechaza las solicitudes de artículos de las bodegas."
                />
                <Card>
                    <CardContent className="pt-6 text-center text-muted-foreground">
                        <Wrench className="mx-auto h-12 w-12" />
                        <p className="mt-4 font-semibold">En Construcción</p>
                        <p className="text-sm">Esta sección está siendo desarrollada para permitir la gestión de solicitudes.</p>
                    </CardContent>
                </Card>
            </div>
        </AppShell>
    )
}

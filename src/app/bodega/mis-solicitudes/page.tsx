
"use client";

import { AppShell } from "@/components/app-shell";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { List } from "lucide-react";

export default function MisSolicitudesBodegaPage() {
    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader 
                    title="Mis Solicitudes de Bodega"
                    description="Aquí puedes ver el historial y estado de todas tus solicitudes de artículos."
                />
                <Card>
                    <CardContent className="pt-6 text-center text-muted-foreground">
                        <List className="mx-auto h-12 w-12" />
                        <p className="mt-4 font-semibold">En Construcción</p>
                        <p className="text-sm">Esta sección mostrará pronto el estado de tus solicitudes.</p>
                    </CardContent>
                </Card>
            </div>
        </AppShell>
    )
}


"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, Archive } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { AppShell } from "@/components/app-shell";

function BodegaPageComponent() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Bodega Administrativa"
                description="Gestiona el inventario de artículos de oficina, aseo y cafetería."
            >
                <div className="flex items-center gap-2">
                    <Button variant="outline">Registrar Entrada</Button>
                    <Button>Registrar Salida</Button>
                </div>
            </PageHeader>

            <Card>
                <CardHeader>
                    <CardTitle>Stock Actual</CardTitle>
                    <CardDescription>
                        Esta funcionalidad está en construcción. Aquí verás el listado de todos los artículos en la bodega administrativa.
                    </CardDescription>
                </CardHeader>
                <CardContent className="text-center text-muted-foreground py-16">
                    <Archive className="mx-auto h-12 w-12" />
                    <p className="mt-4">El inventario de la bodega aparecerá aquí.</p>
                </CardContent>
            </Card>
        </div>
    );
}

export default function BodegaPage() {
    return (
        <AppShell>
            <BodegaPageComponent />
        </AppShell>
    );
}

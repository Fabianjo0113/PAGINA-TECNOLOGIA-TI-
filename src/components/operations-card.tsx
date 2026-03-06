"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Wrench } from "lucide-react";
import Link from 'next/link';

export function OperationsCard() {
    return (
        <Card>
            <CardHeader>
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-500/10 rounded-full">
                        <Wrench className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                        <CardTitle>Operaciones y Soporte</CardTitle>
                        <CardDescription>Métricas y reportes del área técnica.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <Link href="/dashboard/operaciones" className="block p-2 rounded-md hover:bg-muted">Reporte de Operaciones</Link>
                <Link href="/dashboard/inventario" className="block p-2 rounded-md hover:bg-muted">Reporte de Inventario</Link>
                <Link href="/dashboard/operaciones/reporte-semanal" className="block p-2 rounded-md hover:bg-muted">Reporte Semanal de Eficiencia</Link>
            </CardContent>
        </Card>
    );
}

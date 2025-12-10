
"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DollarSign, BarChart, Truck, ShoppingCart } from "lucide-react";
import Link from 'next/link';

export function FinancialCard() {
    return (
        <Card>
            <CardHeader>
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-green-500/10 rounded-full">
                        <BarChart className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                        <CardTitle>Reportes y Consultas</CardTitle>
                        <CardDescription>Analiza la actividad de la plataforma.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <Link href="/admin/elab/reports" className="block p-2 rounded-md hover:bg-muted">Informe de Ventas e-lab</Link>
                <Link href="/inventario-admin/informes" className="block p-2 rounded-md hover:bg-muted">Informe de Movimientos de Stock</Link>
                <Link href="/admin/reportes/encuestas-satisfaccion" className="block p-2 rounded-md hover:bg-muted">Resultados de Encuestas</Link>
            </CardContent>
        </Card>
    );
}


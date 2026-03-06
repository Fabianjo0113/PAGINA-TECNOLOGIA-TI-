"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, ClipboardCheck, DollarSign, FileBarChart, List, Plane, ShoppingCart } from "lucide-react";
import Link from 'next/link';

export function FinancialCard() {
    return (
        <Card>
            <CardHeader>
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-green-500/10 rounded-full">
                        <DollarSign className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                        <CardTitle>Módulos Financieros</CardTitle>
                        <CardDescription>Gestión de viáticos y solicitudes.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
                <Link href="/financiera/dashboard" className="block p-2 rounded-md hover:bg-muted">Dashboard de Viáticos</Link>
                <Link href="/financiera/tabla-viaticos" className="block p-2 rounded-md hover:bg-muted">Tabla de Tarifas de Viáticos</Link>
                <Link href="/financiera/reembolso-gastos" className="block p-2 rounded-md hover:bg-muted">Formato de Reembolso</Link>
                <Link href="/admin/elab/reports" className="block p-2 rounded-md hover:bg-muted">Informe de Ventas e-lab</Link>
                <Link href="/inventario-admin/informes" className="block p-2 rounded-md hover:bg-muted">Informe de Movimientos de Stock</Link>
                <Link href="/admin/reportes/encuestas-satisfaccion" className="block p-2 rounded-md hover:bg-muted">Resultados de Encuestas</Link>
            </CardContent>
        </Card>
    );
}

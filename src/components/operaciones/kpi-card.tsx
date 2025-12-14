
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const kpiData = [
  { id: "kpiTecnicos", label: "Técnicos activos", value: "7", badgeText: "+2 hoy", badgeVariant: "info" },
  { id: "kpiRutasComp", label: "Rutas completadas", value: "12", badgeText: "85% del plan", badgeVariant: "success" },
  { id: "kpiActs", label: "Actividades del día", value: "28", badgeText: "6 pendientes", badgeVariant: "warning" },
  { id: "kpiViaticos", label: "Viáticos (Semana)", value: "$ 1.240.000", badgeText: "Consolidado", badgeVariant: "info" },
];

export function KpiCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>📊 Panel Operativo — Regional Bolívar Sur</CardTitle>
        <CardDescription>Vista general de técnicos en campo, rutas y viáticos asociados.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiData.map((kpi) => (
            <div key={kpi.id} className="p-4 bg-muted/50 rounded-lg">
              <div className="text-sm text-muted-foreground">{kpi.label}</div>
              <div className="text-2xl font-bold">{kpi.value}</div>
              <Badge variant={kpi.badgeVariant as any} className="mt-1">{kpi.badgeText}</Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

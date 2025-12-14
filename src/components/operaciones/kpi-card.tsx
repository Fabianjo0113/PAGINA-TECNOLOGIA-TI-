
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
    <>
      {kpiData.map((kpi) => (
        <Card key={kpi.id}>
            <CardHeader className="pb-2">
              <CardDescription>{kpi.label}</CardDescription>
              <CardTitle className="text-3xl">{kpi.value}</CardTitle>
            </CardHeader>
            <CardContent>
                <Badge variant={kpi.badgeVariant as any}>{kpi.badgeText}</Badge>
            </CardContent>
        </Card>
      ))}
    </>
  );
}

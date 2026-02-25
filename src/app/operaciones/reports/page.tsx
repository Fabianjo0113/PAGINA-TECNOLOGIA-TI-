
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/app-shell";

function ReportsPageComponent() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>📑 Reportes Operativos</CardTitle>
        <CardDescription>Exporta resumen por técnico, rutas y viáticos.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-4">
          <Button>Generar</Button>
          <Button variant="outline">Descargar</Button>
        </div>
        <div className="mt-4 p-4 bg-muted/50 rounded-lg">
          <h4 className="font-semibold text-sm">Vista previa:</h4>
          <pre className="text-xs text-muted-foreground whitespace-pre-wrap mt-2"></pre>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ReportsPage() {
    return (
        <AppShell>
            <ReportsPageComponent />
        </AppShell>
    );
}

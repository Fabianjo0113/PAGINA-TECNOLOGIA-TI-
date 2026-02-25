
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/app-shell";

function RouteManagerPageComponent() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>🧭 Gestor de Rutas</CardTitle>
        <CardDescription>Planifica y registra rutas con integración directa al módulo de viáticos y mapa.</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Simplified form for display */}
        <div className="space-y-4">
          {/* Form inputs would go here */}
        </div>
        <div className="mt-4">
          <h4 className="font-semibold mb-2">Rutas recientes</h4>
          <div className="overflow-x-auto border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Técnico</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Destino</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Example data, would be dynamic */}
                <TableRow>
                  <TableCell>1</TableCell>
                  <TableCell>Fabian C.</TableCell>
                  <TableCell>2025-07-24</TableCell>
                  <TableCell>Zambrano</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function RouteManagerPage() {
    return (
        <AppShell>
            <RouteManagerPageComponent />
        </AppShell>
    );
}

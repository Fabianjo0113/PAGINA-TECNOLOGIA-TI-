
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AppShell } from "@/components/app-shell";

function ViaticosManagerPageComponent() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>💳 Viáticos Integrados</CardTitle>
        <CardDescription>Genera y consolida viáticos por ruta individual, grupal, semanal o mensual.</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Form elements would go here */}
        <div className="mt-4">
          <h4 className="font-semibold mb-2">Historial de Viáticos</h4>
          <div className="overflow-x-auto border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Modo</TableHead>
                  <TableHead>Monto</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Example data, would be dynamic */}
                <TableRow>
                  <TableCell>1</TableCell>
                  <TableCell>individual</TableCell>
                  <TableCell>$50.000</TableCell>
                  <TableCell>Borrador</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ViaticosManagerPage() {
    return (
        <AppShell>
            <ViaticosManagerPageComponent />
        </AppShell>
    );
}


"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { AppShell } from "@/components/app-shell";

function ActivityLogPageComponent() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>🛠️ Registro de Actividades</CardTitle>
      </CardHeader>
      <CardContent>
        {/* Form elements would go here */}
        <div className="mt-4">
          <h4 className="font-semibold mb-2">Actividades recientes</h4>
          <div className="overflow-x-auto border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Técnico</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Tipo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Example data, would be dynamic */}
                <TableRow>
                  <TableCell>1</TableCell>
                  <TableCell>Fabian C.</TableCell>
                  <TableCell>2025-07-24</TableCell>
                  <TableCell>Soporte en sitio</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ActivityLogPage() {
    return (
        <AppShell>
            <ActivityLogPageComponent />
        </AppShell>
    );
}

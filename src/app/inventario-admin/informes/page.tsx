
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function InformesPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Informes de Inventario</CardTitle>
      </CardHeader>
      <CardContent>
        <p>Esta sección mostrará informes detallados sobre el inventario.</p>
        {/* Aquí se agregarán los componentes de los informes */}
      </CardContent>
    </Card>
  );
}


"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { FileText } from "lucide-react";

export default function InformeTecnicoPage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Informe Técnico</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Generación de Informes Técnicos</CardTitle>
          <CardDescription>
            Esta sección está en construcción. Aquí podrás generar informes técnicos detallados.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="mx-auto h-12 w-12" />
            <h3 className="mt-4 text-lg font-semibold">Próximamente</h3>
            <p className="mt-2 text-sm">
                Estamos trabajando para traerte una herramienta poderosa para la creación de informes.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

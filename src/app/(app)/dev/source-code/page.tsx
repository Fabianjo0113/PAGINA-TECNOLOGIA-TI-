"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Folder } from "lucide-react";
import { PageHeader } from "@/components/page-header";

const modules = [
  { name: "app", description: "Páginas, layouts y rutas de la aplicación." },
  { name: "components", description: "Componentes reutilizables de la interfaz." },
  { name: "lib", description: "Funciones de utilidad, acciones y esquemas." },
  { name: "context", description: "Providers de contexto de React." },
  { name: "hooks", description: "Hooks personalizados de React." },
  { name: "firebase", description: "Configuración y helpers de Firebase." },
  { name: "ai", description: "Flujos y configuración de Genkit AI." },
  { name: "root", description: "Archivos de configuración principales." },
];

export default function SourceCodeHomePage() {
  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Explorador de Código Fuente"
        description="Navega por los diferentes módulos del proyecto para ver el código fuente detallado de cada archivo."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map((mod) => (
          <Link href={`/dev/source-code/${mod.name}`} key={mod.name} passHref>
            <Card className="hover:border-primary hover:shadow-lg transition-all h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Folder className="h-5 w-5 text-primary" />
                  <span>{mod.name}</span>
                </CardTitle>
                <CardDescription>{mod.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

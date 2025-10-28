"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowRight, BookOpenText, Wrench, Trash2, FilePlus } from "lucide-react";
import { Button } from "@/components/ui/button";

const tutorials = [
  {
    id: 'jira',
    title: "Crear Caso en Jira",
    href: "/tutoriales/jira",
    icon: Wrench,
    description: "Aprende a reportar un incidente o hacer una solicitud en el centro de servicios."
  },
  {
    id: 'eliminar-fondo-oscuro',
    title: "Eliminar Fondo Oscuro",
    href: "/tutoriales/eliminar-fondo-oscuro",
    icon: Trash2,
    description: "Guía para cambiar la apariencia del escritorio de Windows a modo claro."
  },
  {
    id: 'plantilla',
    title: "Plantilla de Tutorial",
    href: "/tutoriales/plantilla",
    icon: FilePlus,
    description: "Usa esta plantilla para crear nuevas guías y tutoriales para el equipo."
  },
];

export default function TutorialsPage() {
  return (
    <div className="w-full space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Tutoriales y Guías
        </h1>
        <p className="text-muted-foreground">
          Tu centro de recursos para aprender a utilizar nuestras herramientas y sistemas.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {tutorials.map((tutorial) => (
          <Card key={tutorial.id} className="flex flex-col group hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-2">
            <CardHeader className="flex-grow">
              <div className="bg-primary/10 text-primary w-fit p-3 rounded-full mb-4">
                  <tutorial.icon className="h-8 w-8" />
              </div>
              <CardTitle>{tutorial.title}</CardTitle>
              <CardDescription>{tutorial.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                <Link href={tutorial.href}>
                  Ver Tutorial <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

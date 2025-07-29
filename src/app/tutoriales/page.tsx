
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowRight, BookOpenText, Wrench, Trash2 } from "lucide-react";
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
];

export default function TutorialsPage() {
  return (
    <div className="w-full space-y-8">
      <header
        className="relative w-full h-52 bg-cover bg-center rounded-lg overflow-hidden flex flex-col justify-center items-center text-white"
        style={{ backgroundImage: "url('https://i.ibb.co/sJRX9CtC/descarga-12.png')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-black/20 z-0" />
        <div className="relative z-10 text-center">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Tutoriales y Guías
          </h1>
          <p className="mt-2 text-lg md:text-xl max-w-2xl">
            Tu centro de recursos para aprender a utilizar nuestras herramientas y sistemas.
          </p>
        </div>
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

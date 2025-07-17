
"use client";

import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const courseModules = [
  {
    title: "Junta Directiva",
    image: "https://placehold.co/400x200.png",
    aiHint: "board meeting",
    href: "#",
    completed: true,
  },
  {
    title: "Gerencia General",
    image: "https://placehold.co/400x200.png",
    aiHint: "presentation speech",
    href: "#",
    completed: true,
  },
  {
    title: "Gerencia de Mercadeo",
    image: "https://placehold.co/400x200.png",
    aiHint: "team meeting",
    href: "#",
    completed: false,
  },
  {
    title: "Gerencia de Redes Integrales de Servicios",
    image: "https://placehold.co/400x200.png",
    aiHint: "happy team",
    href: "#",
    completed: false,
  },
  {
    title: "Gerencia de Gestión del Riesgo",
    image: "https://placehold.co/400x200.png",
    aiHint: "people working",
    href: "#",
    completed: false,
  },
  {
    title: "Gerencia de Experiencia y Fidelización del Cliente",
    image: "https://placehold.co/400x200.png",
    aiHint: "customer service",
    href: "#",
    completed: false,
  },
  {
    title: "Gerencia de TI",
    image: "https://placehold.co/400x200.png",
    aiHint: "technician work",
    href: "/curso-induccion/sistemas",
    completed: false,
  },
  {
    title: "Gerencia Financiera",
    image: "https://placehold.co/400x200.png",
    aiHint: "finance office",
    href: "#",
    completed: false,
  },
  {
    title: "Gerencias Regionales",
    image: "https://placehold.co/400x200.png",
    aiHint: "office building",
    href: "#",
    completed: false,
  },
  {
    title: "Evaluación de Inducción General",
    image: "https://placehold.co/400x200.png",
    aiHint: "typing keyboard",
    href: "#",
    completed: false,
  },
];

export default function InductionCoursePage() {
  const completedCount = courseModules.filter((m) => m.completed).length;
  const totalCount = courseModules.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="w-full space-y-6">
      <header className="bg-white p-6 rounded-lg shadow-sm">
        <h1 className="text-3xl font-bold text-gray-800">
          Reinducción General Mutualser 2024-2025
        </h1>
        <p className="text-muted-foreground mt-1">
          Bienvenido/a. Selecciona un módulo para comenzar.
        </p>
        <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm font-medium text-gray-600">
                <span>Progreso del Curso</span>
                <span>{Math.round(progress)}% Completo</span>
            </div>
          <Progress value={progress} className="w-full h-2" />
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {courseModules.map((module, index) => (
          <Link href={module.href} key={index}>
            <Card className="group overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
              <div className="relative">
                <Image
                  src={module.image}
                  alt={module.title}
                  width={400}
                  height={200}
                  className="object-cover w-full h-32"
                  data-ai-hint={module.aiHint}
                />
                <div className="absolute top-2 left-2 bg-white/80 backdrop-blur-sm h-6 w-6 flex items-center justify-center rounded-full text-sm font-bold text-primary">
                  {index + 1}
                </div>
                {module.completed && (
                    <div className="absolute top-2 right-2">
                        <Badge variant="default" className="bg-green-600">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Completado
                        </Badge>
                    </div>
                )}
              </div>
              <CardContent className="p-3 bg-primary group-hover:bg-primary/90 text-primary-foreground transition-colors">
                <h3 className="font-semibold text-sm text-center truncate">{module.title}</h3>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

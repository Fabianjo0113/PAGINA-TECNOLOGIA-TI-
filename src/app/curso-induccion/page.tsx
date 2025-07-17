
"use client";

import Link from "next/link";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle, Building, Users, Megaphone, Network, ShieldAlert, HeartHandshake, HardDrive, Banknote, Map, FileCheck, PlayCircle, FileText, Lock, Globe, Tv2, MessageSquare, Palette, Cloud, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const courseModules = [
  {
    title: "Junta Directiva",
    icon: Building,
    completed: true,
    lessons: []
  },
  {
    title: "Gerencia General",
    icon: Users,
    completed: true,
    lessons: []
  },
  {
    title: "Gerencia de Mercadeo",
    icon: Megaphone,
    completed: false,
    lessons: []
  },
  {
    title: "Gerencia de Redes Integrales de Servicios",
    icon: Network,
    completed: false,
    lessons: []
  },
  {
    title: "Gerencia de Gestión del Riesgo",
    icon: ShieldAlert,
    completed: false,
    lessons: []
  },
  {
    title: "Gerencia de Experiencia y Fidelización del Cliente",
    icon: HeartHandshake,
    completed: false,
    lessons: []
  },
  {
    title: "Gerencia de TI",
    icon: HardDrive,
    completed: false,
    lessons: [
      { title: "Inducción de Sistemas", href: "/curso-induccion/sistemas", icon: FileText, type: "Documento" },
      { title: "Ingreso al Dominio Corporativo", href: "/curso-induccion/dominio", icon: Globe, type: "Lección" },
      { title: "Cambio de Contraseña", href: "/curso-induccion/contrasena", icon: Lock, type: "Lección" },
      { title: "Uso del Centro de Servicios (Jira)", href: "/curso-induccion/jira", icon: MessageSquare, type: "Video" },
      { title: "Personalización de Marca", href: "/curso-induccion/marca", icon: Palette, type: "Lección" },
      { title: "Conceptos de OneDrive", href: "/curso-induccion/onedrive/conceptos", icon: Cloud, type: "Lección" },
      { title: "Manejo de Outlook", href: "/curso-induccion/outlook/agregar-cuenta", icon: Mail, type: "Lección" },
    ]
  },
  {
    title: "Gerencia Financiera",
    icon: Banknote,
    completed: false,
    lessons: []
  },
  {
    title: "Gerencias Regionales",
    icon: Map,
    completed: false,
    lessons: []
  },
  {
    title: "Evaluación de Inducción General",
    icon: FileCheck,
    completed: false,
    lessons: []
  },
];

const LessonTypeIcon = ({ type }: { type: string }) => {
  switch (type) {
    case 'Video': return <PlayCircle className="h-4 w-4 text-red-500" />;
    case 'Lección': return <FileText className="h-4 w-4 text-blue-500" />;
    case 'Documento': return <FileText className="h-4 w-4 text-green-500" />;
    default: return <FileText className="h-4 w-4 text-gray-500" />;
  }
};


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
          Bienvenido/a. Selecciona un módulo para comenzar o expande una sección para ver sus temas.
        </p>
        <div className="mt-4 space-y-2">
            <div className="flex justify-between text-sm font-medium text-gray-600">
                <span>Progreso del Curso</span>
                <span>{Math.round(progress)}% Completo</span>
            </div>
          <Progress value={progress} className="w-full h-2" />
        </div>
      </header>

      <Accordion type="single" collapsible className="w-full space-y-4">
        {courseModules.map((module, index) => (
          <AccordionItem value={`item-${index}`} key={index} className="border bg-card rounded-lg shadow-sm data-[state=open]:shadow-md">
            <AccordionTrigger className="p-4 hover:no-underline rounded-lg">
                <div className="flex items-center gap-4 w-full">
                    <div className="bg-primary/10 p-3 rounded-full">
                       <module.icon className="h-6 w-6 text-primary"/>
                    </div>
                    <div className="flex-1 text-left">
                        <h3 className="font-semibold text-base text-card-foreground">{module.title}</h3>
                        <p className="text-sm text-muted-foreground">{module.lessons.length} lecciones</p>
                    </div>
                    {module.completed && (
                        <Badge variant="default" className="bg-green-100 text-green-700 border-green-200 hover:bg-green-200">
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Completado
                        </Badge>
                    )}
                </div>
            </AccordionTrigger>
            <AccordionContent>
                <div className="p-4 pt-0">
                  {module.lessons.length > 0 ? (
                    <ul className="space-y-2">
                      {module.lessons.map((lesson, lessonIndex) => (
                        <li key={lessonIndex}>
                          <Link href={lesson.href} className="flex items-center gap-3 p-3 rounded-md hover:bg-muted transition-colors">
                              <LessonTypeIcon type={lesson.type} />
                              <span className="flex-1 text-sm font-medium text-foreground">{lesson.title}</span>
                              <Badge variant="outline">Ver</Badge>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No hay lecciones disponibles en este módulo por el momento.
                    </p>
                  )}
                </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

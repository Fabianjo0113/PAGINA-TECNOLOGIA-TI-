
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowLeft, ArrowRight, Shield, HardDrive, Info, Target, CheckCircle, Scale } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const objectives = [
  "Comprender las políticas corporativas sobre el uso de la tecnología.",
  "Aprender a utilizar las herramientas de trabajo esenciales de manera eficiente y segura.",
  "Fomentar una cultura de ciberseguridad y responsabilidad digital.",
  "Optimizar el uso de los recursos tecnológicos para mejorar la productividad."
];

const policies = [
  {
    icon: Shield,
    title: "Política de Seguridad de la Información",
    content: "La seguridad es responsabilidad de todos. Tu usuario y contraseña son personales e intransferibles. Nunca los compartas y asegúrate de crear contraseñas robustas. Reporta cualquier actividad sospechosa inmediatamente al equipo de TI."
  },
  {
    icon: HardDrive,
    title: "Política de Uso de Activos",
    content: "Los equipos (computadores, portátiles, etc.) son propiedad de la organización y se te asignan para el desempeño de tus funciones. Eres responsable de su cuidado y buen uso. Está prohibida la instalación de software no autorizado o para uso personal."
  },
  {
    icon: Info,
    title: "Política de Manejo de la Información",
    content: "Toda la información generada como parte de tu trabajo es propiedad de la empresa y debe ser tratada con confidencialidad. Es obligatorio utilizar OneDrive para el almacenamiento y respaldo de todos los archivos de trabajo. No se deben guardar archivos importantes localmente en el disco duro."
  }
];

export default function BuenUsoSistemasPage() {
  
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Inducción de Sistemas</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion/sistemas">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Campus
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Scale className="text-primary"/><span>Buen Uso de los Recursos Tecnológicos</span></CardTitle>
          <CardDescription>
            Este módulo introductorio establece las bases para un uso responsable, seguro y eficiente de las herramientas tecnológicas en Mutual Ser.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <p className="text-muted-foreground">
                Bienvenido/a al portal de TI. Esta inducción está diseñada para familiarizarte con nuestras políticas, herramientas y mejores prácticas. Comprender y seguir estas directrices es fundamental para mantener un entorno de trabajo seguro, proteger la información de la empresa y asegurar que todos podamos colaborar de manera efectiva.
            </p>

            <Accordion type="multiple" defaultValue={['item-1']} className="w-full">
                <AccordionItem value="item-1">
                    <AccordionTrigger className="text-lg font-semibold">
                       <Target className="mr-2 h-5 w-5 text-primary" /> Objetivos del Módulo
                    </AccordionTrigger>
                    <AccordionContent>
                        <ul className="space-y-2 pt-2 pl-4">
                            {objectives.map((obj, index) => (
                                <li key={index} className="flex items-start gap-2">
                                    <CheckCircle className="h-4 w-4 mt-1 text-green-500" />
                                    <span>{obj}</span>
                                </li>
                            ))}
                        </ul>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-2">
                    <AccordionTrigger className="text-lg font-semibold">
                       <Shield className="mr-2 h-5 w-5 text-primary" /> Políticas Fundamentales
                    </AccordionTrigger>
                    <AccordionContent className="space-y-4 pt-4">
                       {policies.map((policy, index) => (
                         <div key={index} className="flex items-start gap-4 p-3 border rounded-lg bg-muted/40">
                            <div className="bg-primary/10 p-2 rounded-full mt-1">
                                <policy.icon className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <h4 className="font-semibold">{policy.title}</h4>
                                <p className="text-sm text-muted-foreground">{policy.content}</p>
                            </div>
                         </div>
                       ))}
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </CardContent>
      </Card>
      
      <CourseProgressIndicator />
      
      <div className="flex justify-end items-center">
          <LessonCompletionButton lessonId="sistemas" nextLessonUrl="/curso-induccion/dominio" />
      </div>
    </div>
  );
}

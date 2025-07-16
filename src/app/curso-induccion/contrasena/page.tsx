
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ArrowLeft, ArrowRight, Target, Calendar, KeyRound, BrainCircuit, ShieldCheck, Link2 } from 'lucide-react';

const objectives = [
  "Entender la importancia del cambio periódico de contraseñas.",
  "Aprender a acceder al portal de cambio de contraseña corporativo.",
  "Aplicar buenas prácticas al momento de definir una nueva clave."
];

const steps = [
  "Accede al portal corporativo de Mutual Ser.",
  "Introduce tu usuario (usuario@mutualser.org) y contraseña actual.",
  "Busca la opción “Cambiar contraseña” o “Actualizar clave” en el menú.",
  "Ingresa tu nueva contraseña siguiendo estas recomendaciones:",
  "- Mínimo 8 caracteres.",
  "- Mezclar letras mayúsculas, minúsculas, números y símbolos.",
  "- Evitar usar información personal (nombre, fecha de nacimiento, etc.).",
  "Confirma el cambio y guarda los datos en un lugar seguro."
];

const bestPractices = [
    "No reutilices contraseñas anteriores.",
    "Usa herramientas de gestión de contraseñas seguras si te cuesta recordarlas.",
    "No compartas tu nueva contraseña con otros compañeros ni escribas tu clave en lugares visibles."
];

export default function PasswordChangePage() {
  const portalUrl = "https://acceso.mutualser.com/authorization.do";

  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Módulo: Cambio Periódico de Contraseña</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Cambio de Contraseña de Correo o Dominio</CardTitle>
          <CardDescription>
            Mantener nuestras contraseñas actualizadas es clave para garantizar la seguridad en línea, proteger la información institucional y evitar accesos no autorizados. Esta medida no solo aplica en entornos corporativos, sino también para nuestras cuentas personales.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <Accordion type="multiple" defaultValue={['item-1']} className="w-full">
                <AccordionItem value="item-1">
                    <AccordionTrigger className="text-lg font-semibold">
                       <Target className="mr-2 h-5 w-5 text-primary" /> Objetivos del Módulo
                    </AccordionTrigger>
                    <AccordionContent>
                        <ul className="space-y-2 pt-2 pl-4">
                            {objectives.map((obj, index) => (
                                <li key={index} className="flex items-start gap-2">
                                    <ShieldCheck className="h-4 w-4 mt-1 text-green-500" />
                                    <span>{obj}</span>
                                </li>
                            ))}
                        </ul>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-2">
                    <AccordionTrigger className="text-lg font-semibold">
                       <Calendar className="mr-2 h-5 w-5 text-primary" /> Frecuencia Recomendada
                    </AccordionTrigger>
                    <AccordionContent>
                       <p className="pt-2">Se recomienda cambiar la contraseña <span className="font-bold">cada mes</span> para mantener la cuenta protegida frente a posibles vulnerabilidades. Esta rutina ayuda a garantizar el correcto funcionamiento de las plataformas y la privacidad de los datos.</p>
                    </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-3">
                    <AccordionTrigger className="text-lg font-semibold">
                       <KeyRound className="mr-2 h-5 w-5 text-primary" /> Pasos para Cambiar tu Contraseña
                    </AccordionTrigger>
                    <AccordionContent>
                        <div className="pt-2 pl-4">
                             <Button asChild size="lg" className="mb-4">
                                <a href={portalUrl} target="_blank" rel="noopener noreferrer">
                                    <Link2 className="mr-2 h-5 w-5" />
                                    Acceder al Portal de Cambio
                                </a>
                            </Button>
                            <ul className="space-y-2">
                                {steps.map((step, index) => (
                                    <li key={index} className={`flex items-start gap-2 ${step.startsWith('- ') ? 'pl-6' : ''}`}>
                                        <ShieldCheck className="h-4 w-4 mt-1 text-green-500" />
                                        <span>{step.replace("👉 https://acceso.mutualser.com/authorization.do", "")}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </AccordionContent>
                </AccordionItem>
                 <AccordionItem value="item-4">
                    <AccordionTrigger className="text-lg font-semibold">
                       <BrainCircuit className="mr-2 h-5 w-5 text-primary" /> Buenas Prácticas
                    </AccordionTrigger>
                    <AccordionContent>
                       <ul className="space-y-2 pt-2 pl-4">
                            {bestPractices.map((tip, index) => (
                                <li key={index} className="flex items-start gap-2">
                                    <ShieldCheck className="h-4 w-4 mt-1 text-green-500" />
                                    <span>{tip}</span>
                                </li>
                            ))}
                        </ul>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </CardContent>
      </Card>
      
      <div className="flex justify-between">
           <Button asChild variant="outline">
              <Link href="/curso-induccion/dominio">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <Button asChild>
              <Link href="/curso-induccion/jira">
                Siguiente Lección <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
          </Button>
      </div>
    </div>
  );
}

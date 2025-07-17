
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { ChevronUp, ArrowRight, ArrowLeft } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { CourseProgressIndicator } from '@/components/course-progress-indicator';
import { LessonCompletionButton } from '@/components/lesson-completion-button';

const hardwareRecommendations = [
    "El uso de los equipos informáticos es personal e intransferible, y deberá ser utilizado para realizar actividades relacionadas con su cargo.",
    "No coma ni deje alimentos y/o bebidas cerca y/o encima del equipo.",
    "Mantenga todos los elementos electromagnéticos como imanes, teléfonos, radios, ventiladores, etc. Lejos de la CPU, monitor (pantalla).",
    "El uso de impresoras y escáneres es exclusivamente para actividades relacionados con el trabajo de cada área, observando una buena cultura de ahorro en suministros y ecología.",
    "No se debe mover ni trasladar el equipo y/o periféricos de un lugar a otro, porque pueden deteriorarse por una manipulación inadecuada.",
    "Está prohibido desmontar, abrir o manipular los dispositivos para retirar o reemplazar componentes del equipo.",
    "Dentro y fuera de Mutual SER EPS, el usuario es responsable de la integridad de los equipos informáticos, hardware, software y/o periféricos que se encuentren asignados."
];

const softwareRecommendations = [
    "Es facultad exclusiva de la Gerencia de Tecnología de la Información realizar la instalación, manipulación y desinstalación de software en los equipos de cómputo propiedad de Mutual SER EPS.",
    "No es responsabilidad de la Gerencia de Tecnología de la Información, el soporte de aplicaciones o dispositivos que no estén estipulados en la tabla de homogenización y que no sean de propiedad o uso de la empresa.",
    "La solicitud de software especializado deberá ser solicitado por un gerente o líder de área a la cual el usuario pertenece, por medio de la mesa de ayuda.",
    "Todo proceso de desarrollo, demostración, adquisición o implementación de aplicaciones del sistema de información debe ser aprobado y supervisado por la Gerencia de Tecnología de la Información, de acuerdo con los lineamientos establecidos.",
    "Juegos y/o entretenimientos. Con independencia de contar o no con licencia de uso respectiva, ningún tipo de software de entretenimiento deberá ser utilizado en los equipos propiedad de MUTUALSER EPS.",
    "Material considerado pornográfico, queda estrictamente prohibida la visualización, descarga y acceso a este tipo de material en los dispositivos suministrados para cumplir sus funciones.",
    "Instalación de software “pirata”. Programas o paquetería, en donde el usuario no cuenta con la licencia y/o el documenta expedido por Instituciones externas, fabricante o autor que ampare su instalación en los equipos de MUTUALSER EPS."
];

export default function SystemInductionPage() {
  return (
    <div className="w-full space-y-4">
       <div className="flex justify-between items-center mb-4">
        {/* The H1 title was removed from here */}
        <div/> {/* Empty div to keep the layout consistent */}
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <header
        className="relative w-full h-48 md:h-64 bg-cover bg-center rounded-lg overflow-hidden"
        style={{ backgroundImage: "url('https://i.ibb.co/k248SrG2/descarga-3.png')" }}
      >
        <div className="absolute inset-0 bg-blue-900/60 flex items-center justify-center">
          <h1 className="text-3xl md:text-5xl font-bold text-white text-center tracking-tight">
            INDUCCIÓN ESPECÍFICA DE BUEN USO <br /> DE SISTEMAS DE INFORMACIÓN
          </h1>
        </div>
      </header>

      <section className="bg-teal-600 text-white p-6 rounded-lg text-center">
        <h2 className="text-xl font-semibold uppercase tracking-wider mb-2">Objetivos</h2>
        <p className="max-w-4xl mx-auto text-sm md:text-base">
          Dar a conocer las recomendaciones de buen uso de dispositivos tecnológicos, Software y demás recursos que asigne Mutual SER EPS para sus funciones dentro de la organización, esto con el fin de garantizar la seguridad e integridad de la información, así como la integridad física de los equipos; y bajo los criterios de austeridad, eficiencia y racionalidad.
        </p>
      </section>

      <section className="bg-teal-700 text-white p-6 rounded-lg">
        <Accordion type="single" collapsible className="w-full" defaultValue="item-1">
            <AccordionItem value="item-1" className="border-b-0">
                <AccordionTrigger className="w-full text-xl font-semibold uppercase tracking-wider hover:no-underline [&>svg]:hidden">
                    <div className="w-full flex justify-center items-center gap-2">
                        <span>RECOMENDACIONES BUEN USO DISPOSITIVOS TECNOLÓGICOS</span>
                        <ChevronUp className="h-6 w-6 transition-transform duration-200" />
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    <div className="flex flex-col md:flex-row items-center gap-8 mt-4">
                        <div className="flex-shrink-0">
                             <Image 
                                src="https://i.ibb.co/nN80GCWL/que-es-hardware.png" 
                                alt="Componentes de hardware" 
                                width={300} 
                                height={300} 
                                className="rounded-lg shadow-lg border-4 border-white/50 object-cover"
                                data-ai-hint="computer hardware"
                              />
                              <Image 
                                src="https://i.ibb.co/xSCfT7qv/hardware1.png" 
                                alt="Componentes de hardware" 
                                width={300} 
                                height={300} 
                                className="rounded-lg shadow-lg border-4 border-white/50 object-cover mt-4"
                                data-ai-hint="computer hardware"
                              />
                        </div>
                        <div className="space-y-4 text-base">
                            <p className="font-semibold italic">
                                Hardware (CPU, monitor, teclado, ratón; periféricos: impresora, scanner, unidades externas, etc), el equipo de cómputo deberá utilizarse como herramienta de apoyo y está limitado a labores específicamente relacionadas con funciones asignadas al cargo de cada colaborador.
                            </p>
                             <ul className="list-disc list-inside space-y-2">
                                {hardwareRecommendations.map((rec, index) => (
                                    <li key={index}>{rec}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </AccordionContent>
            </AccordionItem>
        </Accordion>
      </section>
      
      <section className="bg-teal-700 text-white p-6 rounded-lg">
        <Accordion type="single" collapsible className="w-full" defaultValue="item-1">
            <AccordionItem value="item-1" className="border-b-0">
                <AccordionTrigger className="w-full text-xl font-semibold uppercase tracking-wider hover:no-underline [&>svg]:hidden">
                    <div className="w-full flex justify-center items-center gap-2">
                        <span>RECOMENDACIONES BUEN USO DE SOFTWARE</span>
                        <ChevronUp className="h-6 w-6 transition-transform duration-200" />
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    <div className="flex flex-col md:flex-row items-center gap-8 mt-4">
                        <div className="flex-shrink-0">
                             <Image 
                                src="https://i.ibb.co/Ssvz0J4/software.png" 
                                alt="Software concepts" 
                                width={250} 
                                height={250} 
                                className="rounded-lg shadow-lg border-4 border-white/50 object-cover"
                                data-ai-hint="software interface"
                              />
                              <Image 
                                src="https://i.ibb.co/wVqqBNy/hardware2.png" 
                                alt="Software concepts" 
                                width={250} 
                                height={250} 
                                className="rounded-lg shadow-lg border-4 border-white/50 object-cover mt-4"
                                data-ai-hint="software interface"
                              />
                        </div>
                        <div className="space-y-4 text-base">
                             <ul className="list-disc list-inside space-y-2">
                                {softwareRecommendations.map((rec, index) => (
                                    <li key={index}>{rec}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </AccordionContent>
            </AccordionItem>
        </Accordion>
      </section>
      
      <CourseProgressIndicator />

       <div className="flex justify-between items-center">
            <span /> {/* Placeholder to push the buttons to the right */}
            <LessonCompletionButton lessonId="sistemas" nextLessonUrl="/curso-induccion/dominio" />
      </div>
    </div>
  );
}

"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Image from 'next/image';
import { ChevronUp } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const hardwareRecommendations = [
    "El uso de los equipos informáticos es personal e intransferible, y deberá ser utilizado para realizar actividades relacionadas con su cargo.",
    "No coma ni deje alimentos y/o bebidas cerca y/o encima del equipo.",
    "Mantenga todos los elementos electromagnéticos como imanes, teléfonos, radios, ventiladores, etc. Lejos de la CPU, monitor (pantalla).",
    "El uso de impresoras y escáneres es exclusivamente para actividades relacionados con el trabajo de cada área, observando una buena cultura de ahorro en suministros y ecología.",
    "No se debe mover ni trasladar el equipo y/o periféricos de un lugar a otro, porque pueden deteriorarse por una manipulación inadecuada.",
    "Está prohibido desmontar, abrir o manipular los dispositivos para retirar o reemplazar componentes del equipo.",
    "Dentro y fuera de Mutual SER EPS, el usuario es responsable de la integridad de los equipos informáticos, hardware, software y/o periféricos que se encuentren asignados."
];

export default function SystemInductionPage() {
  return (
    <div className="w-full space-y-4">
      <header
        className="relative w-full h-48 md:h-64 bg-cover bg-center rounded-lg overflow-hidden"
        style={{ backgroundImage: "url('https://i.ibb.co/gJFqg6b/tipografia.png')" }}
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
                                src="https://i.ibb.co/gR5yL7W/hardware.png" 
                                alt="Hardware components" 
                                width={250} 
                                height={250} 
                                className="rounded-lg shadow-lg border-4 border-white/50 object-cover"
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
    </div>
  );
}


"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Palette, Rows, Type, Star, Youtube } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CourseProgressIndicator } from "@/components/course-progress-indicator";

const brandElements = [
  {
    title: "Logotipo",
    description: "Es la cara de nuestra marca. Debe usarse de manera consistente en todas las comunicaciones, respetando sus colores, proporciones y espacio libre.",
    icon: Star,
    image: "https://i.ibb.co/VWKHwtkh/logo-mutualser.png",
    alt: "Logotipo de Mutual Ser"
  },
  {
    title: "Paleta de Colores",
    description: "Nuestros colores corporativos (verde, azul, etc.) transmiten nuestros valores. Utilízalos para reforzar nuestra identidad visual en presentaciones, documentos y otros materiales.",
    icon: Palette,
    image: "https://i.ibb.co/1qK9fcz/paleta-colores.png",
    alt: "Paleta de colores corporativos"
  },
  {
    title: "Tipografía",
    description: "Usamos familias de fuentes específicas (como PT Sans) para asegurar legibilidad y consistencia en todos nuestros textos, tanto digitales como impresos.",
    icon: Type,
    image: "https://i.ibb.co/gJFqg6b/tipografia.png",
    alt: "Ejemplo de tipografía corporativa"
  },
  {
    title: "Plantillas",
    description: "Para documentos, presentaciones y correos, existen plantillas prediseñadas que ya incorporan todos los elementos de nuestra marca. ¡Úsalas siempre que sea posible!",
    icon: Rows,
    image: "https://i.ibb.co/hRmNq6qD/Imagen4.png",
    alt: "Ejemplo de plantilla corporativa"
  }
];

export default function BrandStrategyPage() {
  const videoUrl = "https://api.media.atlassian.com/file/e0799ae5-768a-40a1-ae1b-5cfac4e2a885/artifact/video_1280.mp4/binary/cdn?client=0ba56815-f35b-44a6-96ba-f5c44011e314&collection=contentId-3385524225&max-age=2592000&token=eyJhbGciOiJIUzI1NiJ9.eyJpc3MiOiIwYmE1NjgxNS1mMzViLTQ0YTYtOTZiYS1mNWM0NDAxMWUzMTQiLCJhY2Nlc3MiOnsidXJuOmZpbGVzdG9yZTpjb2xsZWN0aW9uOmNvbnRlbnRJZC0zMzg1NTI0MjI1IjpbInJlYWQiXX0sImV4cCI6MTc1Mjc3NjIwMywibmJmIjoxNzUyNzczMzIzLCJhYUlkIjoiNWJmNDE5MzY2N2U0ZDExNzUxNjZjZDNlIn0.aKeqkE3kNH923xfvm9fbGzFMim_Qb1CxuYDFDItBEWo";
  
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Lección: Importancia de la Personalización de Marca</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>¿Por Qué es Importante Nuestra Marca?</CardTitle>
          <CardDescription>
            Nuestra marca es más que un logo; es nuestra identidad y la promesa que hacemos a nuestros usuarios y al público. Una marca fuerte y consistente nos ayuda a ser reconocibles, a generar confianza y a comunicar nuestros valores de manera efectiva.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <p>Como parte del equipo, cada uno de nosotros es un embajador de la marca. Al utilizar correctamente los elementos de nuestra identidad visual, contribuyes a construir una imagen profesional y unificada. Esto es crucial en cada correo que envías, cada documento que creas y cada presentación que realizas.</p>
          
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="item-1">
              <AccordionTrigger className="text-lg font-semibold">
                Elementos Clave de Nuestra Identidad de Marca
              </AccordionTrigger>
              <AccordionContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                  {brandElements.map((element, index) => (
                    <div key={index} className="flex items-start gap-4 p-4 border rounded-lg bg-muted/40">
                      <div className="bg-primary/10 p-2 rounded-full">
                          <element.icon className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex-1 space-y-2">
                          <h4 className="font-semibold">{element.title}</h4>
                          <p className="text-sm text-muted-foreground">{element.description}</p>
                          <div className="mt-2 flex justify-center p-2 bg-white rounded border">
                            <Image 
                              src={element.image}
                              alt={element.alt}
                              width={200}
                              height={80}
                              className="object-contain"
                            />
                          </div>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
               <AccordionTrigger className="text-lg font-semibold">
                <Youtube className="mr-2 h-5 w-5 text-primary" /> Tutorial en Video
              </AccordionTrigger>
              <AccordionContent>
                <div className="pt-4 space-y-4">
                  <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg">
                    <video
                      className="w-full rounded-md"
                      controls
                      src={videoUrl}
                    >
                      Tu navegador no soporta la etiqueta de video.
                    </video>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>

      <CourseProgressIndicator />
      
      <div className="flex justify-between">
           <Button asChild variant="outline">
              <Link href="/curso-induccion/teamviewer">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <Button asChild>
              <Link href="/curso-induccion/onedrive/conceptos">
                Siguiente Lección <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
          </Button>
      </div>
    </div>
  );
}

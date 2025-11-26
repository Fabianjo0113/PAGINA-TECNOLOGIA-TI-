
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Database, ShieldCheck, UserCheck, BarChart2, CloudCog } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const recommendations = [
  {
    icon: Database,
    title: "1. Optimización de Arquitectura y Escalabilidad",
    content: [
      {
        subTitle: "Estructura de Datos en Firestore",
        points: [
          "**Recomendación:** Utilizar subcolecciones para datos anidados y relacionados. Por ejemplo, en lugar de un array `items` en `viaticos`, crear una subcolección `viaticos/{viaticoId}/items`. Esto mejora la eficiencia de las consultas al no tener que descargar el documento completo para leer un solo ítem.",
          "**Justificación Técnica:** Las consultas en Firestore son superficiales. Al usar subcolecciones, puedes consultar los ítems de un viático sin cargar toda la información del documento principal, reduciendo costos de lectura y mejorando el rendimiento en documentos grandes."
        ]
      },
      {
        subTitle: "Optimización de Cloud Functions",
        points: [
          "**Recomendación:** Implementar Cloud Functions de 2ª generación y especificar la región (ej: `us-central1`) para reducir la latencia. Utilizar la concurrencia mínima para mantener las funciones 'calientes' y reducir los arranques en frío (`cold starts`).",
          "**Justificación Técnica:** Las funciones de 2ª gen. se basan en Cloud Run, ofreciendo mejor rendimiento y escalabilidad. Fijar la región y mantener instancias mínimas reduce drásticamente el tiempo de respuesta en funciones activadas por HTTP o eventos, mejorando la UX en operaciones como la generación de consecutivos."
        ]
      }
    ]
  },
  {
    icon: ShieldCheck,
    title: "2. Seguridad y Autenticación",
    content: [
      {
        subTitle: "Reglas de Seguridad de Firestore",
        points: [
          "**Recomendación:** Implementar reglas de seguridad granulares que validen tanto la autenticación como la estructura de los datos (`request.resource.data`). Por ejemplo, para crear un `acta`, validar que `request.auth.uid` es el técnico asignado y que los campos requeridos no estén vacíos.",
          "**Justificación Técnica:** Las reglas de seguridad son la principal línea de defensa de tu base de datos. Validar el esquema de los datos a nivel de regla previene la escritura de datos corruptos o maliciosos, garantizando la integridad de la información."
        ]
      },
      {
        subTitle: "Autenticación Multi-factor (MFA)",
        points: [
          "**Recomendación:** Habilitar la autenticación multi-factor (MFA) para roles administrativos (`admin`, `financiero`). Esto se puede gestionar desde la consola de Firebase Authentication y no requiere cambios de código significativos.",
          "**Justificación Técnica:** La MFA añade una capa crítica de seguridad para las cuentas con permisos elevados, protegiendo el sistema contra el acceso no autorizado incluso si las credenciales son comprometidas."
        ]
      }
    ]
  },
  {
    icon: UserCheck,
    title: "3. Experiencia de Usuario (UX/UI)",
    content: [
      {
        subTitle: "Uso de Transacciones para Operaciones Críticas",
        points: [
          "**Recomendación:** Envolver operaciones críticas como la creación de un pedido en `e-lab` (que actualiza el stock y crea la orden) dentro de una transacción de Firestore.",
          "**Justificación Técnica:** Las transacciones aseguran la atomicidad de las operaciones. Si la actualización del stock falla, la creación de la orden también se revierte, evitando inconsistencias en los datos y garantizando que un usuario no pueda comprar un producto sin stock."
        ]
      },
      {
        subTitle: "Optimización de Carga con Paginación",
        points: [
          "**Recomendación:** En historiales largos (actas, pedidos, etc.), implementar paginación utilizando `limit()` y `startAfter()` en las consultas de Firestore. Cargar lotes de 20-25 registros a la vez.",
          "**Justificación Técnica:** Descargar colecciones enteras es ineficiente y costoso. La paginación reduce drásticamente el tiempo de carga inicial y el consumo de datos, mejorando la percepción de velocidad y la escalabilidad de la aplicación."
        ]
      }
    ]
  },
  {
    icon: BarChart2,
    title: "4. Monitoreo y Calidad",
    content: [
      {
        subTitle: "Eventos Personalizados en Google Analytics",
        points: [
          "**Recomendación:** Registrar eventos personalizados para acciones clave: `create_acta`, `approve_viatico`, `purchase_elab`. Incluir parámetros relevantes como el rol del usuario o la categoría del producto.",
          "**Justificación Técnica:** Los eventos personalizados permiten un análisis de comportamiento mucho más profundo que las vistas de página. Podrás crear embudos de conversión, segmentar usuarios por comportamiento y entender qué funcionalidades son las más utilizadas."
        ]
      },
      {
        subTitle: "Integración de Firebase Performance Monitoring",
        points: [
          "**Recomendación:** Activar Firebase Performance Monitoring para medir el rendimiento de la red y trazas de código personalizadas en operaciones lentas (ej: generación de PDFs).",
          "**Justificación Técnica:** Performance Monitoring detecta cuellos de botella en tu aplicación, tanto en el cliente como en las funciones de backend. Te permite identificar y solucionar problemas de lentitud que afectan la experiencia del usuario."
        ]
      }
    ]
  },
    {
    icon: CloudCog,
    title: "5. Escalamiento con BigQuery, ML y CI/CD",
    content: [
      {
        subTitle: "Análisis Avanzado con BigQuery",
        points: [
          "**Recomendación:** Utilizar la extensión 'Stream Collections to BigQuery' para sincronizar tus colecciones de Firestore (actas, pedidos, viáticos) con BigQuery. Esto permite realizar análisis complejos que no son posibles con las consultas de Firestore.",
          "**Justificación Técnica:** BigQuery está diseñado para consultas analíticas sobre grandes volúmenes de datos. Podrías, por ejemplo, cruzar datos de mantenimientos con el inventario para predecir fallos de equipos o analizar patrones de gastos en viáticos a lo largo del tiempo."
        ]
      },
      {
        subTitle: "Integración de IA con Genkit y Vertex AI",
        points: [
          "**Recomendación:** Ampliar el uso de Genkit para crear un 'agente de soporte' más avanzado. Conectándolo a Vertex AI, el agente podría analizar las observaciones de las actas para detectar patrones de fallos recurrentes y sugerir acciones proactivas, o analizar imágenes de equipos para pre-diagnosticar problemas.",
          "**Justificación Técnica:** Genkit y Vertex AI permiten ir más allá de un simple chatbot. Se puede construir un sistema que no solo responda preguntas, sino que realice análisis complejos sobre los datos operativos para generar inteligencia de negocio y optimizar los procesos de soporte."
        ]
      },
      {
        subTitle: "Automatización con CI/CD y Firebase Hosting",
        points: [
          "**Recomendación:** Configurar un pipeline de Integración Continua y Despliegue Continuo (CI/CD) usando GitHub Actions o GitLab CI. Cada vez que se haga un `push` a la rama principal, se podría ejecutar automáticamente `npm run build` y `firebase deploy`, desplegando la nueva versión en Firebase Hosting.",
          "**Justificación Técnica:** Un pipeline de CI/CD automatiza el proceso de despliegue, reduce errores manuales y acelera la entrega de nuevas funcionalidades. La integración nativa con Firebase Hosting permite despliegues atómicos y reversiones instantáneas, garantizando alta disponibilidad."
        ]
      }
    ]
  }
];

export default function TechAnalysisPage() {
    return (
        <div className="w-full space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold">Análisis Tecnológico y Plan de Mejora</h1>
                <Button asChild variant="outline">
                    <Link href="/presentacion">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Introducción</CardTitle>
                    <CardDescription>
                        Este documento presenta un análisis de la arquitectura actual del proyecto y propone una serie de mejoras estratégicas para optimizar su rendimiento, seguridad y escalabilidad, aprovechando al máximo el ecosistema de Firebase y Google Cloud.
                    </CardDescription>
                </CardHeader>
            </Card>
            
            <Accordion type="multiple" defaultValue={["item-0", "item-1"]} className="w-full space-y-4">
                {recommendations.map((section, index) => (
                    <AccordionItem value={`item-${index}`} key={index} className="border-none">
                        <AccordionTrigger className="bg-muted hover:bg-muted/80 px-4 py-3 rounded-lg text-lg font-semibold">
                            <div className="flex items-center gap-3">
                                <section.icon className="h-6 w-6 text-primary" />
                                {section.title}
                            </div>
                        </AccordionTrigger>
                        <AccordionContent className="pt-4 space-y-4">
                            {section.content.map((subSection, subIndex) => (
                                <Card key={subIndex}>
                                    <CardHeader>
                                        <CardTitle className="text-base">{subSection.subTitle}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <ul className="space-y-3 list-disc pl-5">
                                            {subSection.points.map((point, pointIndex) => (
                                                <li key={pointIndex} className="text-sm text-muted-foreground">
                                                    <span className="font-semibold text-foreground">Recomendación:</span> {point.split('**Justificación Técnica:**')[0].replace('**Recomendación:**','')}
                                                    <p className="mt-1 pl-4 border-l-2 border-primary/50 text-xs italic"><span className="font-semibold">Justificación Técnica:</span> {point.split('**Justificación Técnica:**')[1]}</p>
                                                </li>
                                            ))}
                                        </ul>
                                    </CardContent>
                                </Card>
                            ))}
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        </div>
    );
}

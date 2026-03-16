
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { CheckCircle, Users, FileText, FileSignature } from "lucide-react";

export default function GestionOperacionesPage() {
    const sections = [
        {
            icon: Users,
            title: "Asigna Técnicos y Despacha Fácil",
            points: [
                "Asigna al técnico más cercano o disponible.",
                "El servicio se actualiza en su calendario al instante.",
                "Reduce las llamadas de coordinación."
            ]
        },
        {
            icon: FileText,
            title: "Ejecuta y Documenta en Campo",
            points: [
                "Accede al historial del cliente y del equipo.",
                "Registra partes usadas y tiempo de forma precisa.",
                "Adjunta evidencia fotográfica."
            ]
        },
        {
            icon: FileSignature,
            title: "Captura la Firma y Cobra Sin Esperas",
            points: [
                "Captura la firma digital en la app.",
                "Orden de servicio en PDF disponible en oficina.",
                "Orden lista para pasar a cobrar."
            ]
        }
    ];

    return (
        <div className="w-full space-y-8">
            <PageHeader 
                title="Flujo de Trabajo del Técnico de Campo"
                description="Desde la asignación hasta el cobro: un ecosistema digital para optimizar cada paso de la operación en campo."
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {sections.map((section, index) => (
                    <Card key={index} className="flex flex-col">
                        <CardHeader>
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary/10 rounded-lg">
                                    <section.icon className="h-6 w-6 text-primary" />
                                </div>
                                <CardTitle>{section.title}</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="flex-grow">
                            <ul className="space-y-3 text-muted-foreground">
                                {section.points.map((point, i) => (
                                    <li key={i} className="flex items-start gap-2">
                                        <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                                        <span>{point}</span>
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}

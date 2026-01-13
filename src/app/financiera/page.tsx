
"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from 'next/link';
import { ArrowRight, Building, Bus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { AppShell } from "@/components/app-shell";

function ViaticosSelectionPage() {
    const options = [
        {
            title: "Viaje Intermunicipal",
            description: "Para desplazamientos entre diferentes municipios que no son sedes principales.",
            icon: Bus,
            href: "/financiera/viaticos/solicitud",
        },
        {
            title: "Visita a Oficinas Regionales",
            description: "Para viajes programados a las oficinas o sedes principales de la organización.",
            icon: Building,
            href: "/financiera/viaticos/solicitud?ambito=interregional",
        },
    ];

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Nueva Solicitud de Viático"
                description="Selecciona el tipo de viaje que vas a realizar para continuar."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {options.map((option) => (
                    <Card key={option.title} className="flex flex-col">
                        <CardHeader>
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-primary/10 rounded-lg">
                                    <option.icon className="h-6 w-6 text-primary"/>
                                </div>
                                <div>
                                    <CardTitle>{option.title}</CardTitle>
                                    <CardDescription>{option.description}</CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="flex-grow"></CardContent>
                        <div className="p-4 pt-0">
                            <Button asChild className="w-full">
                                <Link href={option.href}>
                                    Seleccionar <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                        </div>
                    </Card>
                ))}
            </div>
        </div>
    );
}


export default function ViaticosPage() {
    return (
        <AppShell>
            <ViaticosSelectionPage />
        </AppShell>
    );
}

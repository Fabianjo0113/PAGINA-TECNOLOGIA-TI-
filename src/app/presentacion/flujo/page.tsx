
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Workflow } from "lucide-react";

const MermaidDiagram = ({ id, chart }: { id: string, chart: string }) => {
  return <Skeleton className="h-[400px] w-full" />;
};


export default function FlujoGeneralPage() {
    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Flujograma General del Portal"
                description="Diagrama del ciclo de vida de una operación de soporte, desde la planificación hasta la resolución, mostrando la interacción entre los módulos principales."
            />

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Workflow className="text-primary"/>
                        <span>Ciclo de Vida de una Operación de Soporte</span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex justify-center items-center p-2 sm:p-6 bg-muted/30 rounded-b-lg">
                    <MermaidDiagram id="general-workflow-v2" chart={""} />
                </CardContent>
            </Card>
        </div>
    );
}


"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bot, Workflow, BrainCircuit } from 'lucide-react';
import Link from 'next/link';

const aiFeatures = [
    { href: '/soporte/asistente', label: 'Asistente de Soporte', icon: Bot, description: 'Genera guiones de comunicación.' },
    { href: '/knowledge-base', label: 'Base de Conocimiento IA', icon: BrainCircuit, description: 'Responde preguntas sobre manuales.' },
    { href: '/utilidades/generador-flujograma', label: 'Generador de Flujograma', icon: Workflow, description: 'Crea diagramas desde texto.' },
];

export function AiFeaturesCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-500/10 rounded-full">
                <Bot className="h-6 w-6 text-purple-600" />
            </div>
            <div>
                <CardTitle>Asistentes con IA</CardTitle>
                <CardDescription>Herramientas inteligentes para optimizar tu trabajo.</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {aiFeatures.map(item => (
             <Link href={item.href} key={item.label} className="group block p-2 rounded-md hover:bg-muted">
                <div className="flex items-center gap-3">
                    <item.icon className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                        <p className="font-semibold text-foreground group-hover:text-primary">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                </div>
            </Link>
        ))}
      </CardContent>
    </Card>
  );
}


"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FilePlus, Plane, Archive, Wrench, FileText, Briefcase } from 'lucide-react';
import Link from 'next/link';

const accessItems = [
    { href: '/crear-acta', label: 'Nuevo Checklist', icon: FilePlus, description: 'Inicia un nuevo mantenimiento preventivo.' },
    { href: '/financiera/viaticos', label: 'Nuevo Viático', icon: Plane, description: 'Registra una nueva solicitud de viáticos.' },
    { href: '/inventario', label: 'Ver Inventario', icon: Archive, description: 'Consulta y gestiona los activos de TI.' },
];

export function QuickAccessCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">¿Qué deseas hacer hoy?</CardTitle>
        <CardDescription className="text-xs">Accede rápidamente a las funciones más utilizadas del portal.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {accessItems.map(item => (
            <Link href={item.href} key={item.label} className="group">
                <div className="flex flex-col items-center justify-center p-4 border rounded-lg hover:bg-muted/50 hover:shadow-md transition-all h-full text-center">
                    <div className="p-3 bg-primary/10 rounded-full text-primary transition-transform group-hover:scale-110">
                        <item.icon className="h-6 w-6" />
                    </div>
                    <p className="mt-2 text-sm font-semibold text-gray-800">{item.label}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
                </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

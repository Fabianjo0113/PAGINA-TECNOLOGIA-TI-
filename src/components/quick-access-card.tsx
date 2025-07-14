
"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FilePlus, Plane, Archive, Wrench, FileText, Briefcase } from 'lucide-react';
import Link from 'next/link';

const accessItems = [
    { href: '/crear-acta', label: 'Nuevo Checklist', icon: FilePlus },
    { href: '/financiera/viaticos', label: 'Nuevo Viático', icon: Plane },
    { href: '/inventario', label: 'Inventario', icon: Archive },
    { href: '/admin/elab/products', label: 'Productos e-lab', icon: Wrench, admin: true },
    { href: '/remisiones', label: 'Nueva Remisión', icon: FileText, admin: true },
    { href: '/admin/lider-proceso', label: 'Líder de Proceso', icon: Briefcase, admin: true },
];

export function QuickAccessCard() {
  // In a real app, you would get the user's role and filter `accessItems`
  // For this example, we'll just show all items.

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-lg">¿Qué deseas hacer hoy?</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-center">
          {accessItems.map(item => (
            <Link href={item.href} key={item.label} className="group">
                <div className="flex flex-col items-center justify-center p-4 border rounded-lg hover:bg-muted/50 hover:shadow-sm transition-all h-full">
                    <div className="p-3 bg-primary/10 rounded-full text-primary">
                        <item.icon className="h-8 w-8" />
                    </div>
                    <p className="mt-2 text-sm font-medium text-gray-700">{item.label}</p>
                </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

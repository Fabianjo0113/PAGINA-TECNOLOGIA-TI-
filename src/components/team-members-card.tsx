
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { BookOpen, Briefcase, FileText } from 'lucide-react';
import Link from 'next/link';

export function TeamMembersCard() {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-500/10 rounded-full">
                <Briefcase className="h-6 w-6 text-orange-600" />
            </div>
            <div>
                <CardTitle>Recursos y Documentación</CardTitle>
                <CardDescription>Accede a manuales y tutoriales.</CardDescription>
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <Link href="/tutoriales" className="block p-2 rounded-md hover:bg-muted">Tutoriales y Guías</Link>
        <Link href="/presentacion" className="block p-2 rounded-md hover:bg-muted">Presentaciones del Proyecto</Link>
        <Link href="/curso-induccion" className="block p-2 rounded-md hover:bg-muted">Curso de Inducción</Link>
      </CardContent>
    </Card>
  );
}


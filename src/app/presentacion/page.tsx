
"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, PlusCircle, Loader2, Presentation as PresentationIcon, Trash2, Edit } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getPresentations, deletePresentation, getUserProfile } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';

interface Presentation {
  id: string;
  title: string;
  slug: string;
  description: string;
}

const defaultPresentations: Presentation[] = [
    { id: 'remisiones', title: 'Informe: Módulo de Remisiones', slug: 'remisiones', description: 'Formaliza y documenta el traslado de equipos entre sedes.' },
    { id: 'prestamo-equipo', title: 'Presentación: Préstamo de Equipos', slug: 'prestamo-equipo', description: 'Propuesta para la gestión de solicitudes y seguimiento de equipos.' },
    { id: 'e-lab', title: 'Informe: Tienda Interna "e-lab"', slug: 'e-lab', description: 'Digitaliza la solicitud de componentes y periféricos de TI.' },
    { id: 'encuestas', title: 'Informe: Encuestas de Satisfacción', slug: 'encuestas', description: 'Mide la satisfacción del usuario para la mejora continua.' },
    { id: 'curso-induccion', title: 'Informe: Módulo Curso de Inducción', slug: 'curso-induccion', description: 'Estandariza la capacitación inicial para el equipo de TI.' },
    { id: 'migracion-firebase', title: 'Resumen: Migración de Firebase', slug: 'migracion-firebase', description: 'Análisis del caso de migración de un proyecto de Firebase.' },
    { id: 'flujo-general', title: 'Flujograma General del Portal', slug: 'flujo', description: 'Diagrama de la interacción entre módulos y roles de usuario.' },
    { id: 'informe-viaticos', title: 'Presentación: Flujo de Viáticos', slug: 'informe-viaticos', description: 'Visualización del proceso de solicitud y aprobación de viáticos.' },
    { id: 'presentacion-auxiliares', title: 'Presentación para Auxiliares de TI', slug: 'auxiliares', description: 'Guía sobre el flujo de trabajo de mantenimiento y gestión de actas.' },
];

export default function GeneralPresentationPage() {
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const checkAdmin = async () => {
        if (user) {
            const profile = await getUserProfile(user.uid);
            setIsAdmin(profile?.role === 'admin');
        }
    };
    checkAdmin();
  }, [user]);

  const fetchPresentations = async () => {
    setLoading(true);
    const data = await getPresentations();
    const fetchedSlugs = new Set(data.map(p => p.slug));
    const combined = [...data, ...defaultPresentations.filter(dp => !fetchedSlugs.has(dp.slug))];
    setPresentations(combined);
    setLoading(false);
  };

  useEffect(() => {
    fetchPresentations();
  }, []);

  const handleDelete = async (id: string, title: string) => {
    if (defaultPresentations.some(dp => dp.id === id)) {
        toast({ title: 'Acción no permitida', description: 'Las presentaciones por defecto no se pueden eliminar.', variant: 'destructive' });
        return;
    }
    if (confirm(`¿Estás seguro de que quieres eliminar la presentación "${title}"?`)) {
      const result = await deletePresentation(id);
      if (result.success) {
        toast({ title: 'Presentación Eliminada', description: `"${title}" ha sido eliminada.` });
        fetchPresentations();
      } else {
        toast({ title: 'Error', description: result.error, variant: 'destructive' });
      }
    }
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader 
        title="Centro de Presentaciones"
        description="Informes detallados y resúmenes de los módulos del proyecto."
      />
        {isAdmin && (
          <div className="flex justify-end">
            <Button asChild>
                <Link href="/presentacion/crear">
                <PlusCircle className="mr-2 h-4 w-4" /> Crear Nueva Presentación
                </Link>
            </Button>
          </div>
        )}

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {presentations.map((presentation) => (
            <Card key={presentation.id} className="flex flex-col group hover:border-primary transition-all duration-300 hover:shadow-lg">
              <CardHeader className="flex-grow">
                <CardTitle>{presentation.title}</CardTitle>
                <CardDescription>{presentation.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-between items-center">
                 <Button asChild variant="outline" size="sm">
                   <Link href={`/presentacion/${presentation.slug}`}>
                      Ver <ArrowRight className="ml-2 h-4 w-4" />
                   </Link>
                 </Button>
                 {isAdmin && (
                   <div className="flex gap-2">
                       <Button asChild variant="secondary" size="sm">
                          <Link href={`/presentacion/${presentation.slug}`}>
                              <Edit className="mr-2 h-4 w-4"/> Editar
                          </Link>
                       </Button>
                       {!defaultPresentations.some(dp => dp.id === presentation.id) && (
                         <Button variant="destructive" size="sm" onClick={() => handleDelete(presentation.id, presentation.title)}>
                           <Trash2 className="mr-2 h-4 w-4"/> Eliminar
                         </Button>
                       )}
                   </div>
                 )}
              </CardContent>
            </Card>
          ))}
          {presentations.length === 0 && (
            <Card className="md:col-span-2 lg:col-span-3 text-center">
              <CardContent className="pt-10">
                <PresentationIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No hay presentaciones</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {isAdmin ? "Empieza creando una nueva presentación." : "No hay presentaciones disponibles en este momento."}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

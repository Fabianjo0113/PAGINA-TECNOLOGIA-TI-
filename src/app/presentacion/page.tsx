
"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, PlusCircle, Loader2, Presentation as PresentationIcon, Trash2, Edit, Calendar } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getPresentations, deletePresentation, getUserProfile } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';
import { defaultPresentations } from '@/lib/default-presentations';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface Presentation {
  id: string;
  title: string;
  slug: string;
  description: string;
  createdAt?: string | Date;
}

export default function GeneralPresentationPage() {
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const { toast } = useToast();

  const fetchPresentations = async () => {
    setLoading(true);
    const data = await getPresentations();
    // Ensure default presentations are always included, avoiding duplicates
    const fetchedSlugs = new Set(data.map(p => p.slug));
    const combined = [...data, ...defaultPresentations.filter(dp => !fetchedSlugs.has(dp.slug))];
    setPresentations(combined);
    setLoading(false);
  };

  useEffect(() => {
    const checkAdmin = async () => {
        if (user) {
            const profile = await getUserProfile(user.uid);
            setIsAdmin(profile?.role === 'admin');
        }
    };
    checkAdmin();
    fetchPresentations();
  }, [user]);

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
            <Card key={presentation.id} className="flex flex-col group hover:border-primary transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
              <CardHeader className="flex-grow">
                <div className="bg-primary/10 text-primary w-fit p-3 rounded-full mb-4">
                    <PresentationIcon className="h-8 w-8" />
                </div>
                <CardTitle>{presentation.title}</CardTitle>
                <CardDescription>{presentation.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col flex-grow justify-end">
                <div className="flex items-center gap-2 text-xs text-muted-foreground mb-4">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>
                       {presentation.createdAt 
                        ? format(new Date(presentation.createdAt), "dd 'de' MMMM, yyyy", { locale: es })
                        : 'Fecha no disponible'}
                    </span>
                </div>
                <div className="flex justify-between items-center gap-2">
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
                </div>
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

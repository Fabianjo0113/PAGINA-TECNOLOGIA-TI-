"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, PlusCircle, Loader2, Presentation as PresentationIcon, Trash2, Edit, Calendar } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getPresentations, deletePresentation } from '@/lib/actions/presentations';
import { getUserProfile } from '@/lib/actions/users';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';
import { defaultPresentations } from '@/lib/default-presentations';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AppShell } from '@/components/app-shell';

interface Presentation {
  id: string;
  title: string;
  slug: string;
  description: string;
  createdAt?: string | Date;
}

function GeneralPresentationPageComponent() {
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
            setIsAdmin(profile?.role?.includes('admin'));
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
      >
        {isAdmin && (
            <Button asChild>
                <Link href="/presentacion/crear">
                <PlusCircle className="mr-2 h-4 w-4" /> Crear Nueva Presentación
                </Link>
            </Button>
        )}
      </PageHeader>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {presentations.map((presentation) => (
            <div key={presentation.id} className="card-standard">
                <div className="card-body-standard">
                    <div className="card-info-user">
                        <div className="avatar-circle"><PresentationIcon/></div>
                        <div>
                            <h4 className="card-user-name">{presentation.title}</h4>
                            <span className="card-user-role">{presentation.description}</span>
                        </div>
                    </div>
                     <div className="card-info-route">
                        <div className="card-route-date flex items-center gap-1">
                            <Calendar className="h-3 w-3"/>
                            <span>{presentation.createdAt ? format(new Date(presentation.createdAt), "dd MMM, yyyy", { locale: es }) : 'Fecha no disponible'}</span>
                        </div>
                    </div>
                </div>
                <div className="p-3 border-t flex justify-end gap-2">
                    <Button asChild variant="outline" size="sm">
                       <Link href={`/presentacion/${presentation.slug}`}>
                            Ver <ArrowRight className="ml-2 h-4 w-4" />
                       </Link>
                    </Button>
                    {isAdmin && (
                        <>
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
                        </>
                    )}
                </div>
            </div>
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

export default function GeneralPresentationPage() {
    return (
      <AppShell>
        <GeneralPresentationPageComponent />
      </AppShell>
    );
}

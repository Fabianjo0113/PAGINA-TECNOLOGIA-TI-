"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowRight, PlusCircle, Loader2, BookOpenText, Trash2, Edit, Calendar } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getTutorials, getUserProfile, deleteTutorial } from '@/lib/actions';
import { type TutorialData } from '@/lib/schema';
import { useToast } from '@/hooks/use-toast';
import { PageHeader } from '@/components/page-header';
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

function TutorialsPageComponent() {
  const [tutorials, setTutorials] = useState<(TutorialData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const { toast } = useToast();
  
  const fetchTutorials = async () => {
    setLoading(true);
    const fetchedTutorials = await getTutorials();
    setTutorials(fetchedTutorials);
    setLoading(false);
  }

  useEffect(() => {
    const checkAdmin = async () => {
        if (user) {
            const profile = await getUserProfile(user.uid);
            setIsAdmin(profile?.role?.includes('admin'));
        }
    };
    checkAdmin();
    fetchTutorials();
  }, [user]);

  const handleDelete = async (id: string, title: string) => {
    if (confirm(`¿Estás seguro de que quieres eliminar el tutorial "${title}"?`)) {
        const result = await deleteTutorial(id);
        if (result.success) {
            toast({ title: 'Tutorial Eliminado', description: `El tutorial "${title}" ha sido eliminado.` });
            fetchTutorials();
        } else {
            toast({ title: 'Error', description: result.error, variant: 'destructive' });
        }
    }
  };

  return (
    <div className="w-full space-y-6">
        <PageHeader 
            title="Tutoriales y Guías"
            description="Tu centro de recursos para aprender a utilizar nuestras herramientas y sistemas."
        >
        {isAdmin && (
            <Button asChild className="bg-[#2a2a2a] text-white hover:bg-gray-700">
                <Link href="/tutoriales/crear">
                <PlusCircle className="mr-2 h-4 w-4" /> Crear Nuevo Tutorial
                </Link>
            </Button>
        )}
        </PageHeader>

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tutorials.map((tutorial) => (
            <div key={tutorial.id} className="card-standard">
                <div className="card-body-standard">
                    <div className="card-info-user">
                        <div className="avatar-circle"><BookOpenText/></div>
                        <div>
                            <h4 className="card-user-name">{tutorial.title}</h4>
                            <span className="card-user-role">{tutorial.description}</span>
                        </div>
                    </div>
                </div>
                <div className="p-3 border-t flex justify-end gap-2">
                    <Button asChild variant="outline" size="sm">
                       <Link href={`/tutoriales/${tutorial.slug}`}>
                            Ver <ArrowRight className="ml-2 h-4 w-4" />
                       </Link>
                    </Button>
                    {isAdmin && (
                        <>
                           <Button asChild variant="secondary" size="sm">
                              <Link href={`/tutoriales/${tutorial.slug}`}>
                                  <Edit className="mr-2 h-4 w-4"/> Editar
                              </Link>
                           </Button>
                           <Button variant="destructive" size="sm" onClick={() => handleDelete(tutorial.id, tutorial.title)}>
                               <Trash2 className="mr-2 h-4 w-4"/> Eliminar
                           </Button>
                        </>
                    )}
                </div>
            </div>
          ))}
          {tutorials.length === 0 && (
            <Card className="col-span-full text-center">
              <CardContent className="pt-10">
                <BookOpenText className="mx-auto h-12 w-12 text-muted-foreground" />
                <h3 className="mt-4 text-lg font-semibold">No hay tutoriales</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  {isAdmin ? "Empieza creando un nuevo tutorial." : "No hay tutoriales disponibles en este momento."}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function TutorialsPage() {
    return (
        <AppShell>
            <TutorialsPageComponent />
        </AppShell>
    );
}

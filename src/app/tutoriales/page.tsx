
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowRight, BookOpenText, Wrench, Trash2, FilePlus, Loader2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTutorials, getUserProfile, deleteTutorial } from "@/lib/actions";
import { type TutorialData } from "@/lib/schema";
import { useState, useEffect } from 'react';
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/page-header";
import { useToast } from "@/hooks/use-toast";

export default function TutorialsPage() {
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
            setIsAdmin(profile?.role === 'admin');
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
        />
        {isAdmin && (
          <div className="flex justify-end">
            <Button asChild>
                <Link href="/tutoriales/crear">
                <FilePlus className="mr-2 h-4 w-4" /> Crear Nuevo Tutorial
                </Link>
            </Button>
          </div>
        )}

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tutorials.map((tutorial) => (
            <Card key={tutorial.id} className="flex flex-col group hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
              <CardHeader className="flex-grow">
                <div className="bg-primary/10 text-primary w-fit p-3 rounded-full mb-4">
                    <BookOpenText className="h-8 w-8" />
                </div>
                <CardTitle>{tutorial.title}</CardTitle>
                <CardDescription>{tutorial.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col sm:flex-row justify-between items-center gap-2">
                 <Button asChild variant="outline" className="w-full sm:w-auto">
                   <Link href={`/tutoriales/${tutorial.slug}`}>
                      Ver Tutorial <ArrowRight className="ml-2 h-4 w-4" />
                   </Link>
                 </Button>
                 {isAdmin && (
                   <div className="flex gap-2 w-full sm:w-auto">
                       <Button asChild variant="secondary" size="sm" className="flex-1">
                          <Link href={`/tutoriales/${tutorial.slug}`}>
                              <Edit className="mr-2 h-4 w-4"/> Editar
                          </Link>
                       </Button>
                       <Button variant="destructive" size="sm" className="flex-1" onClick={() => handleDelete(tutorial.id, tutorial.title)}>
                           <Trash2 className="mr-2 h-4 w-4"/> Eliminar
                       </Button>
                   </div>
                 )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

    

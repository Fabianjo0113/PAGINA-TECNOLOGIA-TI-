
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowRight, BookOpenText, Wrench, Trash2, FilePlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTutorials, getUserProfile } from "@/lib/actions";
import { type TutorialData } from "@/lib/schema";
import { useState, useEffect } from 'react';
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/page-header";

export default function TutorialsPage() {
  const [tutorials, setTutorials] = useState<(TutorialData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  
  useEffect(() => {
    const checkAdmin = async () => {
        if (user) {
            const profile = await getUserProfile(user.uid);
            setIsAdmin(profile?.role === 'admin');
        }
    };
    checkAdmin();
  }, [user]);

  useEffect(() => {
    const fetchTutorials = async () => {
      setLoading(true);
      const fetchedTutorials = await getTutorials();
      setTutorials(fetchedTutorials);
      setLoading(false);
    }
    fetchTutorials();
  }, []);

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
            <Card key={tutorial.id} className="flex flex-col group hover:border-primary transition-all duration-300 hover:shadow-xl hover:-translate-y-2">
              <CardHeader className="flex-grow">
                <div className="bg-primary/10 text-primary w-fit p-3 rounded-full mb-4">
                    <BookOpenText className="h-8 w-8" />
                </div>
                <CardTitle>{tutorial.title}</CardTitle>
                <CardDescription>{tutorial.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                  <Link href={`/tutoriales/${tutorial.slug}`}>
                    Ver Tutorial <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

    
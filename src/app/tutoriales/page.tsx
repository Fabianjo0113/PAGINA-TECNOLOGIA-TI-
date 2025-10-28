
"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowRight, BookOpenText, Wrench, Trash2, FilePlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTutorials } from "@/lib/actions";
import { type TutorialData } from "@/lib/schema";
import { useState, useEffect } from 'react';
import { useAuth } from "@/hooks/use-auth";

const ADMIN_EMAIL = 'soporteti.mutualser@gmail.com';

export default function TutorialsPage() {
  const [tutorials, setTutorials] = useState<(TutorialData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  
  const isAdmin = user?.email === ADMIN_EMAIL;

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
      <header className="flex justify-between items-center">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Tutoriales y Guías
          </h1>
          <p className="text-muted-foreground">
            Tu centro de recursos para aprender a utilizar nuestras herramientas y sistemas.
          </p>
        </div>
        {isAdmin && (
          <Button asChild>
            <Link href="/tutoriales/crear">
              <FilePlus className="mr-2 h-4 w-4" /> Crear Nuevo Tutorial
            </Link>
          </Button>
        )}
      </header>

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

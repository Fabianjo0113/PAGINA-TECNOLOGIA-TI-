
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

export default function ForumPage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Foro de Preguntas</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion/sistemas">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Campus
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="text-primary"/>
            <span>Foro de la Comunidad</span>
          </CardTitle>
          <CardDescription>
            Este es un espacio para compartir preguntas, respuestas y conocimiento con tus compañeros.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-20">
          <p className="text-muted-foreground">El foro de preguntas está en construcción.</p>
          <p className="text-sm text-muted-foreground mt-2">¡Vuelve pronto para participar en la conversación!</p>
        </CardContent>
      </Card>

      <CourseProgressIndicator />

      <div className="flex justify-between items-center">
          <Button asChild variant="outline">
              <Link href="/curso-induccion/outlook/firma">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="foro" nextLessonUrl="/curso-induccion/valoracion" />
      </div>
    </div>
  );
}

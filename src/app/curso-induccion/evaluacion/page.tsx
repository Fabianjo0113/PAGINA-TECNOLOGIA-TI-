
"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Award } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

export default function EvaluationPage() {
  return (
    <div className="w-full space-y-8">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Evaluación Final</h1>
        <Button asChild variant="outline">
          <Link href="/curso-induccion/sistemas">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Campus
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="text-primary"/>
            <span>Evaluación para Certificado</span>
          </CardTitle>
          <CardDescription>
            Demuestra lo que has aprendido para obtener tu certificado de finalización del curso.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center py-20">
          <p className="text-muted-foreground">La evaluación final está en construcción.</p>
          <p className="text-sm text-muted-foreground mt-2">¡Pronto podrás poner a prueba tus conocimientos!</p>
        </CardContent>
      </Card>

      <CourseProgressIndicator />

      <div className="flex justify-between items-center">
          <Button asChild variant="outline">
              <Link href="/curso-induccion/valoracion">
                <ArrowLeft className="mr-2 h-4 w-4" /> Lección Anterior
              </Link>
          </Button>
          <LessonCompletionButton lessonId="evaluacion" nextLessonUrl="/curso-induccion" />
      </div>
    </div>
  );
}

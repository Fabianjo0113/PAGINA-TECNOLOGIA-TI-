
"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, MessageSquare, Lightbulb } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { LessonCompletionButton } from "@/components/lesson-completion-button";

const forumQuestions = [
  "¿Qué es el almacenamiento en la nube?",
  "¿Cuáles son los beneficios de usar servicios de OneDrive?",
  "¿Es seguro guardar información en la nube?",
  "¿Cómo se comparte un archivo en la nube?",
  "¿Para qué sirve Microsoft Teams en el entorno laboral?",
  "¿Cómo se comparte un archivo usando OneDrive?",
  "¿Qué ventajas ofrece Outlook para la gestión del correo corporativo?"
];

export default function ForumPage() {
  const [randomQuestion, setRandomQuestion] = useState('');

  useEffect(() => {
    // Select a random question when the component mounts on the client
    const randomIndex = Math.floor(Math.random() * forumQuestions.length);
    setRandomQuestion(forumQuestions[randomIndex]);
  }, []);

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
            Este es un espacio para compartir preguntas, respuestas y conocimiento con tus compañeros. ¡Participa en la conversación!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
            <div className="bg-amber-50 border-l-4 border-amber-400 p-4 rounded-r-lg">
                <div className="flex items-start gap-3">
                    <Lightbulb className="h-6 w-6 text-amber-600 mt-1"/>
                    <div>
                        <h4 className="font-bold">Pregunta del Día:</h4>
                        <p className="text-base text-amber-900 italic">
                            {randomQuestion ? `"${randomQuestion}"` : "Cargando pregunta..."}
                        </p>
                    </div>
                </div>
            </div>
             <div className="text-center py-10">
              <p className="text-muted-foreground">El foro de preguntas está en construcción.</p>
              <p className="text-sm text-muted-foreground mt-2">¡Vuelve pronto para participar en la conversación!</p>
            </div>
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

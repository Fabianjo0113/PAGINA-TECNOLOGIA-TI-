
"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, MessageSquare, Lightbulb, Send, CheckCircle, ArrowRight, Loader2 } from 'lucide-react';
import { CourseProgressIndicator } from "@/components/course-progress-indicator";
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { markLessonAsCompleted } from '@/lib/actions';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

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
  const [answer, setAnswer] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    // Select a random question when the component mounts on the client
    const randomIndex = Math.floor(Math.random() * forumQuestions.length);
    setRandomQuestion(forumQuestions[randomIndex]);
  }, []);

  const handleCompleteAndContinue = () => {
    setIsLoading(true);
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        // Here you could save the 'answer' state to your database if needed.
        // For now, we just mark the lesson as completed.
        const result = await markLessonAsCompleted(user.uid, 'foro');
        if (result.success) {
          toast({
            title: "¡Respuesta Enviada!",
            description: "Gracias por tu participación. Pasando a la siguiente lección.",
          });
          router.push('/curso-induccion/valoracion');
        } else {
          toast({
            title: "Error",
            description: result.error || "No se pudo marcar la lección como completada.",
            variant: "destructive",
          });
          setIsLoading(false);
        }
      } else {
        toast({
          title: "Error de Autenticación",
          description: "No estás autenticado. Por favor, inicia sesión.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    });
  };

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
             <div className="space-y-2">
                <Label htmlFor="forum-answer" className="font-semibold">Tu Respuesta:</Label>
                <Textarea 
                    id="forum-answer"
                    placeholder="Escribe tu respuesta aquí..."
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    rows={5}
                />
            </div>
             <div className="flex justify-end">
                <Button onClick={handleCompleteAndContinue} disabled={isLoading || !answer.trim()}>
                    {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <Send className="mr-2 h-4 w-4" />
                    )}
                    <span>Responder y Continuar</span>
                </Button>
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
      </div>
    </div>
  );
}


"use client";

import { useState } from 'react';
import { Button } from './ui/button';
import { ArrowRight, Loader2, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { markLessonAsCompleted } from '@/app/actions';

interface LessonCompletionButtonProps {
  lessonId: string;
  nextLessonUrl: string;
}

export function LessonCompletionButton({ lessonId, nextLessonUrl }: LessonCompletionButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleComplete = () => {
    setIsLoading(true);
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        const result = await markLessonAsCompleted(user.uid, lessonId);
        if (result.success) {
          toast({
            title: "¡Lección Completada!",
            description: "¡Buen trabajo! Pasando a la siguiente lección.",
          });
          router.push(nextLessonUrl);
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
    <Button onClick={handleComplete} disabled={isLoading}>
      {isLoading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <CheckCircle className="mr-2 h-4 w-4" />
      )}
      <span>Marcar como Completada y Continuar</span>
      <ArrowRight className="ml-2 h-4 w-4" />
    </Button>
  );
}

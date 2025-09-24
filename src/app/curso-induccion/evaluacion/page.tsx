
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Timer, Send, CheckCircle, XCircle, Award, Repeat } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useToast } from '@/hooks/use-toast';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { markLessonAsCompleted } from '@/lib/actions';

const allQuestions = [
  // Set 1
  {
    type: 'multiple',
    question: "¿Cuál es el propósito de cambiar la contraseña regularmente en un entorno corporativo?",
    options: ["Para que el sistema funcione más rápido", "Para evitar que se bloquee el correo electrónico", "Para mejorar la velocidad de la red", "Para mantener la seguridad de la cuenta"],
    answer: "Para mantener la seguridad de la cuenta"
  },
  {
    type: 'multiple',
    question: "¿Qué herramienta de Microsoft 365 se utiliza principalmente para reuniones virtuales y chats?",
    options: ["OneDrive", "Outlook", "Word", "Teams"],
    answer: "Teams"
  },
  {
    type: 'multiple',
    question: "¿Qué se debe hacer primero al reportar un problema técnico?",
    options: ["Reiniciar el equipo sin decir nada", "Verificar y documentar el problema antes de contactar soporte", "Formatear el equipo", "Esperar que se solucione solo"],
    answer: "Verificar y documentar el problema antes de contactar soporte"
  },
  {
    type: 'multiple',
    question: "¿Cuál de las siguientes opciones es una buena práctica de seguridad informática?",
    options: ["Compartir contraseñas por correo", "Usar la misma contraseña en todos los sistemas", "Activar el bloqueo automático de pantalla", "Desactivar el antivirus para que el equipo sea más rápido"],
    answer: "Activar el bloqueo automático de pantalla"
  },
  {
    type: 'multiple',
    question: "¿Qué aplicación de Microsoft 365 permite almacenar archivos en la nube?",
    options: ["Excel", "OneDrive", "PowerPoint", "Teams"],
    answer: "OneDrive"
  },
  { type: 'boolean', question: "El ingreso al dominio permite que el equipo se conecte a la red corporativa.", answer: "Verdadero" },
  { type: 'boolean', question: "Microsoft Word se utiliza para enviar correos electrónicos.", answer: "Falso" },
  { type: 'boolean', question: "Es recomendable cambiar la contraseña cada 6 meses o menos.", answer: "Verdadero" },
  { type: 'boolean', question: "OneDrive sirve para editar imágenes.", answer: "Falso" },
  { type: 'boolean', question: "El soporte técnico solo se debe contactar si el equipo está completamente apagado.", answer: "Falso" },
  // Set 2
  {
    type: 'multiple',
    question: "¿Qué se necesita para ingresar al dominio corporativo desde un equipo nuevo?",
    options: ["Tener acceso a redes sociales", "Instalar juegos en el equipo", "Usar una cuenta personal de correo", "Contar con credenciales corporativas y conexión a la red"],
    answer: "Contar con credenciales corporativas y conexión a la red"
  },
  {
    type: 'multiple',
    question: "¿Cuál es la función principal de Outlook en Microsoft 365?",
    options: ["Crear hojas de cálculo", "Enviar y recibir correos electrónicos", "Diseñar presentaciones", "Editar imágenes"],
    answer: "Enviar y recibir correos electrónicos"
  },
  {
    type: 'multiple',
    question: "¿Qué acción se recomienda al recibir un correo sospechoso?",
    options: ["Compartirlo con amigos", "No abrirlo y reportarlo al área de seguridad", "Descargar todos los archivos adjuntos", "Responder solicitando más información"],
    answer: "No abrirlo y reportarlo al área de seguridad"
  },
  {
    type: 'multiple',
    question: "¿Qué herramienta permite editar documentos en línea de forma colaborativa?",
    options: ["Paint", "Word Online", "VLC Media Player", "WinRAR"],
    answer: "Word Online"
  },
  {
    type: 'multiple',
    question: "¿Cuál es el objetivo de la inducción de sistemas en una empresa?",
    options: ["Enseñar a usar redes sociales", "Informar sobre políticas y buen uso de recursos tecnológicos", "Aprender a jugar en el computador", "Configurar videojuegos"],
    answer: "Informar sobre políticas y buen uso de recursos tecnológicos"
  },
  { type: 'boolean', question: "Microsoft Teams permite realizar videollamadas y compartir archivos.", answer: "Verdadero" },
  { type: 'boolean', question: "Es seguro compartir tu contraseña con compañeros de trabajo si confías en ellos.", answer: "Falso" },
  { type: 'boolean', question: "El soporte técnico puede ayudarte a recuperar el acceso si olvidaste tu contraseña.", answer: "Verdadero" },
  { type: 'boolean', question: "OneDrive es una herramienta para crear presentaciones animadas.", answer: "Falso" },
  { type: 'boolean', question: "El cambio de contraseña ayuda a proteger la información personal y corporativa.", answer: "Verdadero" },
];

const shuffleArray = (array: any[]) => {
    let currentIndex = array.length, randomIndex;
    while (currentIndex !== 0) {
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;
        [array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
    }
    return array;
};

const PASSING_SCORE = 80;
const TOTAL_QUESTIONS = 10;
const MAX_ATTEMPTS = 3;
const EXAM_DURATION = 15 * 60; // 15 minutes in seconds

export default function EvaluationPage() {
    const { toast } = useToast();
    const [questions, setQuestions] = useState<typeof allQuestions>([]);
    const [answers, setAnswers] = useState<Record<number, string>>({});
    const [timeLeft, setTimeLeft] = useState(EXAM_DURATION);
    const [score, setScore] = useState<number | null>(null);
    const [attempts, setAttempts] = useState(0);
    const [quizState, setQuizState] = useState<'not_started' | 'in_progress' | 'finished'>('not_started');

    const startQuiz = () => {
        if (attempts >= MAX_ATTEMPTS) {
            toast({ title: "Límite de intentos alcanzado", description: "Has alcanzado el número máximo de intentos.", variant: "destructive" });
            return;
        }
        const multipleChoiceQuestions = shuffleArray(allQuestions.filter(q => q.type === 'multiple')).slice(0, 5);
        const booleanQuestions = shuffleArray(allQuestions.filter(q => q.type === 'boolean')).slice(0, 5);
        setQuestions(shuffleArray([...multipleChoiceQuestions, ...booleanQuestions]));
        setAnswers({});
        setTimeLeft(EXAM_DURATION);
        setScore(null);
        setAttempts(prev => prev + 1);
        setQuizState('in_progress');
    };

    useEffect(() => {
        if (quizState !== 'in_progress' || timeLeft <= 0) {
            return;
        }
        const timer = setInterval(() => {
            setTimeLeft(prevTime => {
                if (prevTime <= 1) {
                    clearInterval(timer);
                    handleSubmit();
                    return 0;
                }
                return prevTime - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [quizState, timeLeft]);
    
    const handleSubmit = () => {
        let correctAnswers = 0;
        questions.forEach((q, index) => {
            if (answers[index] === q.answer) {
                correctAnswers++;
            }
        });
        const finalScore = (correctAnswers / questions.length) * 100;
        setScore(finalScore);
        setQuizState('finished');

        if (finalScore >= PASSING_SCORE) {
             onAuthStateChanged(auth, async (user) => {
                if (user) {
                   await markLessonAsCompleted(user.uid, 'evaluacion');
                }
            });
            toast({ title: "¡Felicidades!", description: `Has aprobado con un ${finalScore.toFixed(0)}%.`, duration: 5000 });
        } else {
            toast({ title: "Intento no superado", description: `Tu puntuación fue de ${finalScore.toFixed(0)}%.`, variant: "destructive", duration: 5000 });
        }
    };

    const handleAnswerChange = (questionIndex: number, answer: string) => {
        setAnswers(prev => ({ ...prev, [questionIndex]: answer }));
    };

    const formatTime = (seconds: number) => {
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    if (quizState === 'not_started') {
        return (
            <Card className="w-full max-w-3xl mx-auto">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Award className="text-primary"/><span>Evaluación Final del Curso de Inducción</span></CardTitle>
                    <CardDescription>Demuestra tus conocimientos para obtener tu certificado.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p>Esta evaluación consta de <strong>{TOTAL_QUESTIONS} preguntas</strong> seleccionadas al azar.</p>
                    <p>Tienes <strong>{EXAM_DURATION / 60} minutos</strong> para completarla.</p>
                    <p>Necesitas una puntuación del <strong>{PASSING_SCORE}%</strong> o más para aprobar.</p>
                    <p>Tienes un máximo de <strong>{MAX_ATTEMPTS} intentos</strong>.</p>
                </CardContent>
                <CardFooter>
                    <Button onClick={startQuiz} size="lg">Iniciar Evaluación (Intento {attempts + 1} de {MAX_ATTEMPTS})</Button>
                </CardFooter>
            </Card>
        );
    }
    
     if (quizState === 'finished') {
        const passed = score !== null && score >= PASSING_SCORE;
        return (
             <Card className="w-full max-w-3xl mx-auto">
                 <CardHeader className="text-center">
                    <div className="mx-auto bg-green-100 rounded-full p-3 w-fit mb-4">
                        {passed ? <Award className="h-10 w-10 text-green-600" /> : <XCircle className="h-10 w-10 text-red-600" />}
                    </div>
                    <CardTitle className="text-2xl">{passed ? '¡Evaluación Aprobada!' : 'Intento Finalizado'}</CardTitle>
                    <CardDescription>Tu puntuación fue del:</CardDescription>
                    <p className="text-4xl font-bold pt-2">{score?.toFixed(0)}%</p>
                </CardHeader>
                <CardContent className="text-center space-y-4">
                     {passed ? (
                         <p className="text-green-600">¡Felicidades! Has completado exitosamente la inducción. Ya puedes generar tu certificado.</p>
                     ) : attempts < MAX_ATTEMPTS ? (
                         <p>No alcanzaste el {PASSING_SCORE}% necesario para aprobar. Te quedan {MAX_ATTEMPTS - attempts} intentos.</p>
                     ) : (
                         <p className="text-destructive">Has agotado todos tus intentos. Por favor, revisa el material del curso y contacta a un administrador.</p>
                     )}
                </CardContent>
                <CardFooter className="flex justify-center gap-4">
                    {passed ? (
                        <Button asChild><Link href="/curso-induccion"><Award className="mr-2 h-4 w-4" /> Finalizar y ver Certificado</Link></Button>
                    ) : attempts < MAX_ATTEMPTS ? (
                        <Button onClick={startQuiz}><Repeat className="mr-2 h-4 w-4" /> Volver a Intentar</Button>
                    ) : (
                         <Button asChild variant="outline"><Link href="/curso-induccion/sistemas"><ArrowLeft className="mr-2 h-4 w-4" /> Volver al Curso</Link></Button>
                    )}
                </CardFooter>
            </Card>
        );
    }

    return (
        <div className="w-full space-y-6">
            <Card className="sticky top-4 z-10">
                <CardContent className="p-4 flex justify-between items-center">
                    <h1 className="text-xl font-bold">Evaluación Final</h1>
                    <div className="flex items-center gap-2 text-lg font-semibold bg-primary text-primary-foreground px-3 py-1 rounded-full">
                        <Timer className="h-5 w-5" />
                        <span>{formatTime(timeLeft)}</span>
                    </div>
                </CardContent>
            </Card>

            <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-8">
                {questions.map((q, index) => (
                    <Card key={index}>
                        <CardHeader>
                            <CardTitle>Pregunta {index + 1}</CardTitle>
                            <CardDescription>{q.question}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <RadioGroup onValueChange={(value) => handleAnswerChange(index, value)} value={answers[index] || ''}>
                                {q.type === 'multiple' && q.options?.map((option, optIndex) => (
                                    <div key={optIndex} className="flex items-center space-x-2">
                                        <RadioGroupItem value={option} id={`q${index}-opt${optIndex}`} />
                                        <Label htmlFor={`q${index}-opt${optIndex}`} className="font-normal">{option}</Label>
                                    </div>
                                ))}
                                {q.type === 'boolean' && (
                                    <>
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value="Verdadero" id={`q${index}-true`} />
                                            <Label htmlFor={`q${index}-true`} className="font-normal">Verdadero</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <RadioGroupItem value="Falso" id={`q${index}-false`} />
                                            <Label htmlFor={`q${index}-false`} className="font-normal">Falso</Label>
                                        </div>
                                    </>
                                )}
                            </RadioGroup>
                        </CardContent>
                    </Card>
                ))}
                <div className="flex justify-end">
                    <Button type="submit" size="lg">
                        <Send className="mr-2 h-4 w-4"/>
                        Finalizar y Enviar Evaluación
                    </Button>
                </div>
            </form>
        </div>
    );
}


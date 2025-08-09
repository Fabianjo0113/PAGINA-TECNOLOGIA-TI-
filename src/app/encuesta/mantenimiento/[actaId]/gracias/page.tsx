
"use client";

import { useEffect, useState } from 'react';
import { useParams, notFound, useRouter } from 'next/navigation';
import { getSatisfaccionMantenimiento } from '@/app/actions';
import type { SatisfaccionMantenimientoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft, Star, ThumbsUp, ThumbsDown, MessageSquare } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

function SurveyResponseItem({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex justify-between items-center py-2 border-b">
            <p className="text-sm text-muted-foreground">{label}</p>
            <div className="text-sm font-semibold text-right">{value}</div>
        </div>
    );
}


export default function GraciasPage() {
    const params = useParams<{ actaId: string }>();
    const [surveyData, setSurveyData] = useState<SatisfaccionMantenimientoData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchSurveyData() {
            const data = await getSatisfaccionMantenimiento(params.actaId);
            if (!data) {
                notFound();
            }
            setSurveyData(data);
            setLoading(false);
        }
        fetchSurveyData();
    }, [params.actaId]);
    
    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
        );
    }
    
    if (!surveyData) return null;

    return (
        <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
            <Card className="w-full max-w-lg shadow-lg">
                <CardHeader className="text-center">
                    <div className="mx-auto bg-green-100 rounded-full p-3 w-fit">
                        <ThumbsUp className="h-10 w-10 text-green-600" />
                    </div>
                    <CardTitle className="mt-4 text-2xl">¡Gracias por tu opinión!</CardTitle>
                    <CardDescription>
                        Hemos recibido tus respuestas para el acta <strong>{surveyData.actaConsecutivo}</strong>.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <h3 className="text-lg font-semibold text-center">Resumen de tu Encuesta</h3>
                    <div className="border rounded-lg p-4 bg-muted/50 space-y-2">
                       <SurveyResponseItem 
                         label="¿Se resolvió tu solicitud?"
                         value={
                            <span className={cn("font-bold", surveyData.resuelto === 'si' ? 'text-green-600' : 'text-red-600')}>
                                {surveyData.resuelto === 'si' ? 'Sí' : 'No'}
                            </span>
                         }
                       />
                       <SurveyResponseItem 
                         label="¿El tiempo de respuesta fue adecuado?"
                         value={
                            <span className={cn("font-bold", surveyData.tiempoRespuesta === 'si' ? 'text-green-600' : 'text-red-600')}>
                                {surveyData.tiempoRespuesta === 'si' ? 'Sí' : 'No'}
                            </span>
                         }
                       />
                       <SurveyResponseItem 
                         label="Calidad del servicio"
                         value={
                            <div className="flex items-center">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Star 
                                        key={i} 
                                        className={cn("h-5 w-5", (surveyData.calidad || 0) > i ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300')} 
                                    />
                                ))}
                            </div>
                         }
                       />
                       {surveyData.comentarios && (
                           <div className="pt-2">
                             <p className="text-sm text-muted-foreground mb-1 flex items-center gap-2"><MessageSquare className="h-4 w-4"/>Comentarios Adicionales:</p>
                             <blockquote className="border-l-2 pl-3 text-sm italic">
                                "{surveyData.comentarios}"
                             </blockquote>
                           </div>
                       )}
                    </div>
                </CardContent>
                <CardFooter>
                    <Button asChild className="w-full">
                       <Link href="/actas">
                         <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Listado de Actas
                       </Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}


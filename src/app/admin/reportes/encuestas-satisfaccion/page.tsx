
"use client";

import { useEffect, useState, useMemo } from 'react';
import { getSatisfaccionSurveys } from '@/lib/actions';
import type { SatisfaccionMantenimientoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Star, ThumbsUp, ThumbsDown, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';

const StatCard = ({ title, value, icon: Icon }: { title: string; value: string | number; icon: React.ElementType }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);

function EncuestasSatisfaccionPageComponent() {
    const [surveys, setSurveys] = useState<(SatisfaccionMantenimientoData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            const data = await getSatisfaccionSurveys();
            setSurveys(data);
            setLoading(false);
        }
        fetchData();
    }, []);

    const stats = useMemo(() => {
        if (surveys.length === 0) {
            return {
                total: 0,
                avgRating: 0,
                resolutionRate: 0,
                responseTimeRate: 0
            };
        }

        const totalRating = surveys.reduce((acc, survey) => acc + (survey.calidad || 0), 0);
        const resolvedCount = surveys.filter(s => s.resuelto === 'si').length;
        const goodResponseTimeCount = surveys.filter(s => s.tiempoRespuesta === 'si').length;

        return {
            total: surveys.length,
            avgRating: totalRating / surveys.length,
            resolutionRate: (resolvedCount / surveys.length) * 100,
            responseTimeRate: (goodResponseTimeCount / surveys.length) * 100,
        };
    }, [surveys]);
    
    if (loading) {
        return (
            <div className="space-y-6">
                <Skeleton className="h-10 w-1/3" />
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Skeleton className="h-28 w-full" />
                    <Skeleton className="h-28 w-full" />
                    <Skeleton className="h-28 w-full" />
                    <Skeleton className="h-28 w-full" />
                </div>
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Informe de Satisfacción"
                description="Análisis de las encuestas de mantenimiento completadas."
            />

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Total Encuestas" value={stats.total} icon={Star} />
                <StatCard title="Calificación Promedio" value={`${stats.avgRating.toFixed(2)} / 5`} icon={Star} />
                <StatCard title="Tasa de Resolución" value={`${stats.resolutionRate.toFixed(1)}%`} icon={CheckCircle} />
                <StatCard title="Tasa de Respuesta Adecuada" value={`${stats.responseTimeRate.toFixed(1)}%`} icon={ThumbsUp} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Detalle de Encuestas</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Acta</TableHead>
                                <TableHead>Fecha</TableHead>
                                <TableHead className="text-center">Resolvió</TableHead>
                                <TableHead className="text-center">Tiempo</TableHead>
                                <TableHead className="text-center">Calidad</TableHead>
                                <TableHead>Comentarios</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {surveys.length > 0 ? surveys.map(survey => (
                                <TableRow key={survey.id}>
                                    <TableCell className="font-medium">{survey.actaConsecutivo}</TableCell>
                                    <TableCell>{survey.fechaCreacion ? format(new Date(survey.fechaCreacion), 'dd/MM/yy') : 'N/A'}</TableCell>
                                    <TableCell className="text-center">
                                        {survey.resuelto === 'si' ? <CheckCircle className="h-5 w-5 text-green-500 mx-auto" /> : <XCircle className="h-5 w-5 text-red-500 mx-auto" />}
                                    </TableCell>
                                     <TableCell className="text-center">
                                        {survey.tiempoRespuesta === 'si' ? <ThumbsUp className="h-5 w-5 text-green-500 mx-auto" /> : <ThumbsDown className="h-5 w-5 text-red-500 mx-auto" />}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center justify-center gap-1">
                                            {Array.from({ length: 5 }).map((_, i) => (
                                                <Star key={i} className={cn("h-4 w-4", (survey.calidad || 0) > i ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300')} />
                                            ))}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-xs max-w-[300px] truncate" title={survey.comentarios}>
                                        {survey.comentarios || <span className="text-muted-foreground italic">Sin comentarios</span>}
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center h-24 text-muted-foreground">
                                        No hay encuestas completadas todavía.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}


export default function EncuestasSatisfaccionPage() {
    return (
        <AppShell>
            <EncuestasSatisfaccionPageComponent />
        </AppShell>
    );
}
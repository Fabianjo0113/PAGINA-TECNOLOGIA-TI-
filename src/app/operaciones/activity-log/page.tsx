"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, List } from 'lucide-react';
import { AppShell } from "@/components/app-shell";
import { PageHeader } from '@/components/page-header';
import { getAllInventarioHistory } from '@/lib/actions/inventory';
import { TimelineEvent } from '@/components/timeline-event';

function ActivityLogPageComponent() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
        setLoading(true);
        const historyData = await getAllInventarioHistory();
        setHistory(historyData);
        setLoading(false);
    };
    fetchData();
  }, []);

  return (
    <div className="w-full space-y-6">
        <PageHeader 
            title="Registro de Actividades del Sistema"
            description="Un historial cronológico de todas las acciones importantes realizadas en los activos."
        />
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><List /> Últimas Actividades</CardTitle>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="flex justify-center items-center h-48">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                ) : history.length > 0 ? (
                    <div className="space-y-8">
                        {history.map((evento, index) => (
                            <TimelineEvent key={evento.id} evento={evento} isLast={index === history.length - 1} />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-10 text-muted-foreground">
                        <p>No se han registrado actividades todavía.</p>
                    </div>
                )}
            </CardContent>
        </Card>
    </div>
  );
}

export default function ActivityLogPage() {
    return (
        <AppShell>
            <ActivityLogPageComponent />
        </AppShell>
    );
}

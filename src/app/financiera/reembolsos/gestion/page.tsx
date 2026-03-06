
"use client";

import { useEffect, useState } from 'react';
import { getReembolsosPendientes, gestionarReembolso } from '@/lib/actions/reembolso';
import type { ReembolsoGastoData } from '@/lib/schema';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Check, X, User, Calendar, DollarSign, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { PageHeader } from '@/components/page-header';
import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/utils';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

export default function GestionReembolsosPage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [reembolsos, setReembolsos] = useState<(ReembolsoGastoData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [dialogState, setDialogState] = useState<{ open: boolean; type: 'Aprobado' | 'Rechazado'; reembolsoId: string | null; motivo?: string }>({ open: false, type: 'Aprobado', reembolsoId: null });

    const fetchPendientes = async () => {
        setLoading(true);
        const data = await getReembolsosPendientes();
        setReembolsos(data);
        setLoading(false);
    };

    useEffect(() => {
        fetchPendientes();
    }, []);

    const openDialog = (reembolsoId: string, type: 'Aprobado' | 'Rechazado') => {
        setDialogState({ open: true, type, reembolsoId, motivo: '' });
    };

    const handleAction = async () => {
        if (!dialogState.reembolsoId || !user) return;

        if (dialogState.type === 'Rechazado' && !dialogState.motivo?.trim()) {
            toast({ title: "Error", description: "El motivo de rechazo es obligatorio.", variant: "destructive" });
            return;
        }

        setActionLoading(dialogState.reembolsoId);
        const result = await gestionarReembolso(dialogState.reembolsoId, dialogState.type, user.uid, dialogState.motivo);
        
        if (result.success) {
            toast({ title: `Solicitud ${dialogState.type}`, description: `El reembolso ha sido actualizado.` });
            fetchPendientes();
        } else {
            toast({ title: "Error", description: result.error, variant: "destructive" });
        }

        setActionLoading(null);
        setDialogState({ open: false, type: 'Aprobado', reembolsoId: null });
    };

    if (loading) {
        return (
             <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>
        );
    }
    
    return (
        <AppShell>
            <div className="w-full space-y-6">
                <PageHeader 
                    title="Gestión de Reembolsos"
                    description="Aprueba o rechaza las solicitudes de reembolso pendientes."
                />
                {reembolsos.length === 0 ? (
                    <Card>
                        <CardContent className="pt-6 text-center text-muted-foreground">
                            <Check className="mx-auto h-12 w-12 text-green-500" />
                            <p className="mt-4 font-semibold">Todo al día</p>
                            <p className="text-sm">No hay solicitudes de reembolso pendientes.</p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {reembolsos.map(r => (
                            <Card key={r.id}>
                                <CardHeader>
                                    <div className="flex justify-between items-start">
                                        <CardTitle className="text-base">#{r.consecutivo}</CardTitle>
                                        <Badge variant="secondary">{r.estado}</Badge>
                                    </div>
                                    <CardDescription className="text-xs pt-1">{format(new Date(r.fecha as string), 'PPP', { locale: es })}</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <div className="flex items-center gap-2 text-sm"><User className="h-4 w-4 text-muted-foreground"/><span>{r.responsable}</span></div>
                                    <div className="flex items-center gap-2 text-sm"><DollarSign className="h-4 w-4 text-muted-foreground"/><span>{formatCurrency(r.valorTotal)}</span></div>
                                    <Button variant="outline" size="sm" className="w-full mt-2" asChild><Link href={`/financiera/reembolsos/${r.id}`}><Eye className="mr-2 h-4 w-4"/>Ver Detalles</Link></Button>
                                </CardContent>
                                <CardFooter className="flex gap-2">
                                    <Button variant="destructive" size="sm" className="w-full" onClick={() => openDialog(r.id, 'Rechazado')} disabled={actionLoading === r.id}><X className="mr-2 h-4 w-4"/> Rechazar</Button>
                                    <Button size="sm" className="w-full" onClick={() => openDialog(r.id, 'Aprobado')} disabled={actionLoading === r.id}><Check className="mr-2 h-4 w-4"/> Aprobar</Button>
                                </CardFooter>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            <AlertDialog open={dialogState.open} onOpenChange={(open) => !open && setDialogState({ ...dialogState, open: false })}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar {dialogState.type}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {dialogState.type === 'Rechazado' 
                                ? 'Por favor, proporciona un motivo para el rechazo.' 
                                : '¿Estás seguro de que quieres aprobar esta solicitud?'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    {dialogState.type === 'Rechazado' && (
                        <div className="py-2">
                            <Label htmlFor="motivo-rechazo" className="text-sm">Motivo del rechazo</Label>
                            <Textarea id="motivo-rechazo" value={dialogState.motivo || ''} onChange={(e) => setDialogState(s => ({ ...s, motivo: e.target.value }))} className="mt-2" />
                        </div>
                    )}
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={handleAction} disabled={actionLoading === dialogState.reembolsoId}>
                            {actionLoading === dialogState.reembolsoId && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}
                            Confirmar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </AppShell>
    );
}

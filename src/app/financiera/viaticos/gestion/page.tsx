
"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { getPendingViaticos, updateViaticoStatus, getUserProfile } from '@/lib/actions';
import type { ViaticosData } from '@/lib/schema';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Wrench, Package, Loader2, User, Clock, DollarSign, Plane } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Link from 'next/link';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ViaticoStatusActions } from '@/components/viatico-status-actions';
import { ViaticosPreview } from '@/components/viaticos-preview';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { PageHeader } from '@/components/page-header';

const statusColors: { [key in NonNullable<ViaticosData['status']>]: string } = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-300',
  'Aprobado por Líder': 'bg-blue-100 text-blue-800 border-blue-300',
  'Rechazado': 'bg-red-100 text-red-800 border-red-300',
  'Pagado': 'bg-green-100 text-green-800 border-green-300',
};

const formatCurrency = (value: number | undefined | null) => {
    if (value === undefined || value === null) return '$ 0';
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
};

const calculateTotal = (items: ViaticosData['items']) => {
    if (!items) return 0;
    return items.reduce((total, item) => {
      return total + 
        (Number(item.transporteIntermunicipal) || 0) +
        (Number(item.transporteUrbano) || 0) +
        (Number(item.viaticoPernoctado) || 0) +
        (Number(item.viaticosSinPernotar) || 0) +
        (Number(item.alimentacion) || 0);
    }, 0);
};

export default function GestionViaticosPage() {
    const [allViaticos, setAllViaticos] = useState<(ViaticosData & { id: string })[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedViatico, setSelectedViatico] = useState<(ViaticosData & { id: string }) | null>(null);
    const [isManagementDialogOpen, setIsManagementDialogOpen] = useState(false);
    const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
    const [userRole, setUserRole] = useState<string | null>(null);

    const fetchViaticosAndProfile = async (user: FirebaseUser) => {
        setLoading(true);
        const [data, profile] = await Promise.all([
            getPendingViaticos(),
            getUserProfile(user.uid)
        ]);
        setAllViaticos(data);
        setUserRole(profile?.cargo || '');
        setLoading(false);
    }

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                setCurrentUser(user);
                fetchViaticosAndProfile(user);
            } else {
                setLoading(false);
            }
        });
        return () => unsubscribe();
    }, []);

    const viaticos = useMemo(() => {
        if (userRole === 'COORDINADOR DE SOPORTE') {
            return allViaticos.filter(v => v.cargo === 'AUXILIAR DE SERVICIO TI');
        }
        return allViaticos;
    }, [allViaticos, userRole]);


    const handleOpenManagementDialog = (viatico: ViaticosData & { id: string }) => {
        setSelectedViatico(viatico);
        setIsManagementDialogOpen(true);
    };

    const handleActionSuccess = () => {
        if(currentUser) {
            fetchViaticosAndProfile(currentUser);
        }
        setIsManagementDialogOpen(false);
        setSelectedViatico(null);
    };
    
    const { pendientes, aprobados } = useMemo(() => {
        return {
            pendientes: viaticos.filter(v => v.status === 'Pendiente'),
            aprobados: viaticos.filter(v => v.status === 'Aprobado por Líder'),
        };
    }, [viaticos]);

    if (loading) {
        return (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <PageHeader 
                title="Gestión de Viáticos"
                description="Aprueba, rechaza o procesa las solicitudes de viáticos pendientes."
            />
            
            <Section title="Pendientes de Aprobación" solicitudes={pendientes} onManageClick={handleOpenManagementDialog} />
            <Section title="Aprobados para Pago" solicitudes={aprobados} onManageClick={handleOpenManagementDialog} />

            <Dialog open={isManagementDialogOpen} onOpenChange={setIsManagementDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
                    <DialogHeader>
                        <DialogTitle>Gestionar Viático #{selectedViatico?.consecutivo}</DialogTitle>
                        <DialogDescription>
                            Revisa la información y aprueba o rechaza la solicitud.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedViatico && (
                        <div className="flex-grow overflow-y-auto pr-6 -mr-6">
                            <div className="space-y-4">
                                <ViaticoStatusActions viaticoId={selectedViatico.id} currentStatus={selectedViatico.status || 'Pendiente'} onActionSuccess={handleActionSuccess}/>
                                <ViaticosPreview data={selectedViatico} />
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

interface SectionProps {
    title: string;
    solicitudes: (ViaticosData & { id: string })[];
    onManageClick: (viatico: ViaticosData & { id: string }) => void;
}

function Section({ title, solicitudes, onManageClick }: SectionProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                {solicitudes.length === 0 ? (
                    <div className="text-center py-10">
                        <Package className="mx-auto h-12 w-12 text-muted-foreground" />
                        <p className="mt-4 text-muted-foreground">¡Todo al día! No hay solicitudes en esta sección.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {solicitudes.map((viatico, index) => {
                            const total = calculateTotal(viatico.items);
                            return (
                                <Card key={`${viatico.id}-${index}`} className="flex flex-col overflow-hidden shadow-sm hover:shadow-md transition-shadow">
                                    <CardContent className="p-4 flex-grow space-y-2">
                                        <div className="flex justify-between items-start">
                                            <p className="font-bold text-gray-800">{viatico.consecutivo}</p>
                                            <Badge variant="outline" className={cn("text-xs", statusColors[viatico.status])}>
                                                {viatico.status}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <User className="h-4 w-4 shrink-0" />
                                            <span className="font-medium truncate">{viatico.nombreTrabajador || 'N/A'}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Clock className="h-4 w-4 shrink-0" />
                                            <span>
                                                {viatico.items[0]?.fechaSalida ? format(new Date(viatico.items[0].fechaSalida), 'dd MMM', { locale: es }) : 'N/A'} - {viatico.items[viatico.items.length - 1]?.fechaRetorno ? format(new Date(viatico.items[viatico.items.length - 1].fechaRetorno!), 'dd MMM', { locale: es }) : 'N/A'}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground font-semibold">
                                            <DollarSign className="h-4 w-4 shrink-0 text-green-600" />
                                            <span className="text-green-700">{formatCurrency(total)}</span>
                                        </div>
                                    </CardContent>
                                    <div className="p-2 bg-primary">
                                        <Button size="sm" className="w-full bg-transparent hover:bg-primary/80 text-white shadow-none" onClick={() => onManageClick(viatico)}>
                                            <Wrench className="mr-2 h-4 w-4" />
                                            Gestionar
                                        </Button>
                                    </div>
                                </Card>
                            )
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

    

"use client";

import { getViaticos, getViaticosData } from '@/lib/actions/viaticos';
import { getPlantaPersonal } from '@/lib/actions/planta-personal';
import { calculateTotalViatico, saveViatico } from '@/lib/actions/viaticos';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Eye, PlusCircle, Package, MoreHorizontal, Loader2, Plane, FilePlus } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { cn, formatCurrency } from '@/lib/utils';
import type { PrestamoEquipoData, ViaticosData, PlantaPersonalData } from '@/lib/schema';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/hooks/use-auth';
import { useState, useEffect, useCallback } from 'react';
import { AppShell } from '@/components/app-shell';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ViaticosForm } from '@/components/viaticos-form';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';


const statusColors: { [key in NonNullable<ViaticosData['status']>]: string } = {
  'Pendiente': 'bg-yellow-100 text-yellow-800 border-yellow-200',
  'Aprobado (Pendiente)': 'bg-orange-100 text-orange-800 border-orange-200',
  'Aprobado por Lider': 'bg-blue-100 text-blue-800 border-blue-200',
  'Aprobado por Gerencia': 'bg-sky-100 text-sky-800 border-sky-200',
  'Rechazado': 'bg-red-100 text-red-800 border-red-200',
  'Programado': 'bg-purple-100 text-purple-800 border-purple-200',
  'Pagado': 'bg-green-100 text-green-800 border-green-200',
  'Anulado': 'bg-gray-100 text-gray-800 border-gray-200',
};

function HistorialViaticosPageComponent() {
  const [viaticos, setViaticos] = useState<(ViaticosData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [plantaPersonal, setPlantaPersonal] = useState<(PlantaPersonalData & { id: string })[]>([]);
  const [allViaticosData, setAllViaticosData] = useState<any[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { user, userProfile } = useAuth();
  const { toast } = useToast();
  const router = useRouter();


  const fetchViaticos = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [data, personal, viaticosRates] = await Promise.all([
      getViaticos({
        userId: user.uid,
        userRoles: Array.isArray(userProfile?.role) ? userProfile!.role : [userProfile!.role || ''],
        userName: userProfile?.displayName || ''
      }),
      getPlantaPersonal(),
      getViaticosData()
    ]);
    setViaticos(data);
    setPlantaPersonal(personal);
    setAllViaticosData(viaticosRates);
    setLoading(false);
  }, [user, userProfile]);

  useEffect(() => {
    if(user && userProfile) {
        fetchViaticos();
    }
  }, [user, userProfile, fetchViaticos]);

  const handleSaveViatico = async (data: ViaticosData) => {
    setIsSaving(true);
    const result = await saveViatico(data);
    setIsSaving(false);
    if (result.id) {
        toast({ title: "Solicitud Enviada", description: `Tu solicitud de viático (${result.consecutivoPlaceholder}) ha sido registrada.` });
        setIsFormOpen(false);
        fetchViaticos(); // Refresh the list
    } else {
        toast({ title: "Error al Guardar", description: result.error || "No se pudo guardar la solicitud.", variant: "destructive" });
    }
  };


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
        title="Historial de Viáticos"
        description="Consulta todas las solicitudes de viáticos registradas."
      >
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
                 <Button className="bg-[#2a2a2a] text-white hover:bg-gray-700">
                    <FilePlus className="mr-2 h-4 w-4" /> Nueva Solicitud
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-7xl h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Nueva Solicitud de Viático</DialogTitle>
                    <DialogDescription>Completa los pasos para generar la solicitud.</DialogDescription>
                </DialogHeader>
                <div className="flex-grow overflow-hidden">
                    <ViaticosForm
                        onSubmit={handleSaveViatico}
                        isLoading={isSaving}
                        plantaPersonal={plantaPersonal}
                        allViaticosData={allViaticosData}
                    />
                </div>
            </DialogContent>
        </Dialog>
      </PageHeader>

      {viaticos.length === 0 ? (
        <Card>
            <CardContent className="pt-10 text-center text-muted-foreground">
                <Plane className="mx-auto h-12 w-12" />
                <h3 className="mt-4 text-lg font-semibold">No hay solicitudes</h3>
                <p className="mt-2 text-sm">Aún no se han registrado solicitudes de viáticos.</p>
            </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="table-responsive">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Consecutivo</TableHead>
                    <TableHead>Fecha Solicitud</TableHead>
                    <TableHead>Solicitante</TableHead>
                    <TableHead>Destino(s)</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {viaticos.map((viatico) => (
                    <TableRow key={viatico.id}>
                      <TableCell className="font-medium">{viatico.consecutivo || 'N/A'}</TableCell>
                      <TableCell>
                        {viatico.fecha ? format(new Date(viatico.fecha as string), "dd 'de' MMM, yyyy", { locale: es }) : 'N/A'}
                      </TableCell>
                      <TableCell>{viatico.nombreTrabajador}</TableCell>
                      <TableCell className="max-w-[200px] truncate">
                          {viatico.items?.map(i => i.destino).join(', ') || 'N/A'}
                      </TableCell>
                       <TableCell>{formatCurrency(calculateTotalViatico(viatico.items))}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(statusColors[viatico.status || 'Pendiente'])}>
                          {viatico.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Abrir menú</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/financiera/viaticos/${viatico.id}`}>
                                <Eye className="mr-2 h-4 w-4" /> Ver Detalles
                              </Link>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function HistorialViaticosPage() {
    return (
        <AppShell>
            <HistorialViaticosPageComponent />
        </AppShell>
    )
}
    

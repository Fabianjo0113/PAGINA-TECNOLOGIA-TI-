
import { getInventarioEquipo } from '@/app/actions';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft, Pencil } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';

const DetailItem = ({ label, value }: { label: string; value?: string | number | null | Date | boolean }) => {
    if (value === null || value === undefined || value === '') return null;
    let displayValue: React.ReactNode = value;
    if (typeof value === 'boolean') {
        displayValue = value ? 'Sí' : 'No';
    } else if (value instanceof Date) {
        displayValue = format(value, "dd 'de' MMMM 'de' yyyy", { locale: es });
    }
    return (
        <div className="flex flex-col">
            <p className="text-xs font-semibold text-muted-foreground">{label}</p>
            <p className="text-sm">{String(displayValue)}</p>
        </div>
    );
};

const DeviceCard = ({ title, device }: { title: string; device?: { marcaModelo?: string, placa?: string, serial?: string, estado?: string } }) => {
    if (!device || (!device.marcaModelo && !device.placa && !device.serial && !device.estado)) return null;

    return (
        <Card>
            <CardHeader className="p-4">
                <CardTitle className="text-base">{title}</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 p-4 pt-0 text-sm">
                <DetailItem label="Marca/Modelo" value={device.marcaModelo} />
                <DetailItem label="Placa" value={device.placa} />
                <DetailItem label="Serial" value={device.serial} />
                <DetailItem label="Estado" value={device.estado} />
            </CardContent>
        </Card>
    );
}

export default async function ViewInventarioPage({ params }: { params: { id: string } }) {
  const item = await getInventarioEquipo(params.id);

  if (!item) {
    notFound();
  }

  return (
    <div className="w-full space-y-6">
        <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold">Detalle del Equipo</h1>
            <div className="flex gap-2">
                 <Button variant="outline" asChild>
                    <Link href="/inventario">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Inventario
                    </Link>
                </Button>
                <Button asChild>
                    <Link href={`/inventario/${item.id}/edit`}>
                        <Pencil className="mr-2 h-4 w-4" /> Editar Equipo
                    </Link>
                </Button>
            </div>
        </div>

        <Card>
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-2xl">{item.nombreEquipo}</CardTitle>
                        <CardDescription>Activo Fijo: {item.activoFijo || 'N/A'}</CardDescription>
                    </div>
                    <Badge variant={item.estado === 'bueno' || item.estado === 'nuevo' ? 'outline' : 'secondary'} className={item.estado === 'bueno' || item.estado === 'nuevo' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                        {item.estado || 'N/A'}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <DetailItem label="Número de Serie" value={item.numeroSerie} />
                <DetailItem label="Marca" value={item.marca} />
                <DetailItem label="Modelo" value={item.modelo} />
                <DetailItem label="Tipo de Equipo" value={item.tipoEquipo} />
                <DetailItem label="¿En Servicio?" value={item.enServicio} />
            </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
                <CardHeader>
                    <CardTitle>Información de Asignación</CardTitle>
                </CardHeader>
                 <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <DetailItem label="Responsable" value={item.responsable} />
                    <DetailItem label="Cédula" value={item.cedula} />
                    <DetailItem label="Cargo" value={item.cargo} />
                    <DetailItem label="Dependencia o Área" value={item.dependencia} />
                    <DetailItem label="Regional" value={item.regional} />
                    <DetailItem label="Ubicación" value={item.ubicacion} />
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>Información de Compra</CardTitle>
                </CardHeader>
                 <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <DetailItem label="Precio de Compra" value={item.precioCompra ? `$${item.precioCompra.toLocaleString()}` : 'N/A'} />
                    <DetailItem label="Fecha de Compra" value={item.fechaCompra} />
                    <DetailItem label="Fecha de Garantía" value={item.fechaGarantia} />
                </CardContent>
            </Card>
        </div>

        <div>
            <h2 className="text-xl font-bold mb-4">Dispositivos Asociados</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <DeviceCard title="Monitor" device={item.monitor} />
                <DeviceCard title="Impresora" device={item.impresora} />
                <DeviceCard title="Escáner" device={item.escaner} />
                <DeviceCard title="Teléfono IP" device={item.telefonoIp} />
                <DeviceCard title="Otro Dispositivo" device={item.otroDispositivo} />
            </div>
        </div>

        <CardFooter className="justify-end p-0 pt-6">
             <span className="text-xs text-muted-foreground">Registrado el {item.createdAt ? format(new Date(item.createdAt), 'dd/MM/yyyy') : 'N/A'}</span>
        </CardFooter>
    </div>
  );
}

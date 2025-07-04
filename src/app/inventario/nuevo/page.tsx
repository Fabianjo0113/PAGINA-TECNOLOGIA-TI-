import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NuevoEquipoPage() {
  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Agregar Nuevo Equipo al Inventario</h1>
        <Button asChild variant="outline">
          <Link href="/inventario">
            <ArrowLeft className="mr-2 h-4 w-4" /> Volver al Inventario
          </Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Formulario de Nuevo Equipo</CardTitle>
          <CardDescription>
            Esta funcionalidad está en construcción. Aquí irá el formulario para agregar un nuevo equipo directamente al inventario.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Próximamente...</p>
        </CardContent>
      </Card>
    </div>
  );
}

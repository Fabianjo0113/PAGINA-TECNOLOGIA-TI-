
"use client";

import { useState, useEffect } from 'react';
import { useParams, useRouter, notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import EditLiderLoading from './loading';

// Hardcoded data as the single source of truth for this feature
const lideres = [
  {
    nombre: 'DIANA CAROLINA GIRALDO ROSERO',
    cargo: 'COORDINADOR DE SOPORTE',
    area: 'GERENCIA DE TI',
  },
  {
    nombre: 'DAYANA ALEJANDRA RODRIGUEZ PEREZ',
    cargo: 'ASISTENTE ADMINISTRATIVO',
    area: 'ADMINISTRATIVA',
  },
  {
    nombre: 'NARVAEZ SAENZ ANGELA ESTHER',
    cargo: 'COORDINADORA REGIONAL BSUR',
    area: 'SERVICIOS',
  },
  {
    nombre: 'CLAUDIA PATRICIA IBAÑEZ PAREDES',
    cargo: 'ANALISTA DE OPERACIONES',
    area: 'OPERACIONES',
  },
];

export default function EditLiderPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { toast } = useToast();
  const id = parseInt(params.id, 10);

  const [lider, setLider] = useState<{ nombre: string; area: string; cargo: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(true);

  useEffect(() => {
    if (isNaN(id) || id < 0 || id >= lideres.length) {
      notFound();
    } else {
      const currentLider = lideres[id];
      setLider({ nombre: currentLider.nombre, area: currentLider.area, cargo: currentLider.cargo });
      setIsPageLoading(false);
    }
  }, [id]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate saving. In a real app, this would be an API call.
    // The change won't persist because the data is hardcoded.
    setTimeout(() => {
      setIsLoading(false);
      toast({
        title: "Líder Actualizado",
        description: `Los datos para ${lider?.nombre} han sido actualizados (simulación).`,
      });
      router.push('/admin/lider-proceso');
    }, 1000);
  };

  if (isPageLoading || !lider) {
    return <EditLiderLoading />;
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
       <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Editar Líder de Proceso</h1>
        <p className="text-muted-foreground">Modifica la información del líder seleccionado.</p>
      </header>
      <Card>
        <form onSubmit={handleSave}>
          <CardHeader>
            <CardTitle>Datos del Líder</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre del Superior</Label>
              <Input
                id="nombre"
                value={lider.nombre}
                onChange={(e) => setLider({ ...lider, nombre: e.target.value })}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dependencia">Dependencia de Area</Label>
              <Input
                id="dependencia"
                value={lider.area}
                onChange={(e) => setLider({ ...lider, area: e.target.value })}
                disabled={isLoading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cargo">Cargo</Label>
              <Input
                id="cargo"
                value={lider.cargo}
                onChange={(e) => setLider({ ...lider, cargo: e.target.value })}
                disabled={isLoading}
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-end">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Guardar Cambios
                </>
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}

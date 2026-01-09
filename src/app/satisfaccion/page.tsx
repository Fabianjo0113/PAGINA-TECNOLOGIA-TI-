
"use client";

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText } from 'lucide-react';
import { AppShell } from '@/components/app-shell';

function SatisfaccionPageComponent() {
  return (
    <div className="flex justify-center items-center pt-10">
      <Card className="w-full max-w-2xl text-center">
        <CardHeader>
          <CardTitle className="text-3xl">Bienvenido al Portal de Encuestas</CardTitle>
          <CardDescription className="text-lg pt-2">
            Tu opinión es clave para mejorar nuestros procesos y la atención institucional.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Al hacer clic en "Iniciar Encuesta", el sistema identificará tu perfil y te presentará las preguntas correspondientes.
          </p>
        </CardContent>
        <CardFooter className="flex justify-center">
            <Button asChild size="lg">
                <Link href="/satisfaccion/encuesta">
                    <FileText className="mr-2 h-5 w-5" />
                    Iniciar Encuesta
                </Link>
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

export default function SatisfaccionPage() {
    return (
        <AppShell>
            <SatisfaccionPageComponent />
        </AppShell>
    )
}

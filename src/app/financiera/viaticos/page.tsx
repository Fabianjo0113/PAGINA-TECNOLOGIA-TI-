
"use client";

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plane } from 'lucide-react';

export default function ViaticosPage() {
  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Gestión de Viáticos</h1>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plane />
            <span>Control de Viáticos</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            Funcionalidad para la gestión de viáticos en construcción.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

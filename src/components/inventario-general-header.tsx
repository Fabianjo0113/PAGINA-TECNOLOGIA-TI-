
"use client";

import { Button } from '@/components/ui/button';
import { Download, Search, PlusCircle, Upload } from 'lucide-react';
import { Input } from '@/components/ui/input';
import Link from 'next/link';

// Extracted header to a separate component to keep layout clean
export function InventarioGeneralHeader() {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <h1 className="text-3xl font-bold">Inventario de Equipos</h1>
      <div className="flex items-center gap-2 w-full sm:w-auto">
        <div className="relative flex-grow">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search" 
            placeholder="Buscar..." 
            className="pl-8 w-full"
            // The search logic is now handled in the page itself
          />
        </div>
        <Button asChild variant="outline">
          <Link href="/inventario/nuevo">
            <PlusCircle className="mr-2 h-4 w-4" /> Nuevo
          </Link>
        </Button>
        <Button variant="outline">
          <Upload className="mr-2 h-4 w-4" /> Importar
        </Button>
        <Button variant="outline">
          <Download className="mr-2 h-4 w-4" /> Exportar
        </Button>
      </div>
    </div>
  );
}

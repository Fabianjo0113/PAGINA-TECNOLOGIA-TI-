
"use client";

import { getActas } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect, useCallback, useMemo } from 'react';
import type { ActaData } from '@/lib/schema';
import { ActasList } from '@/components/actas-list'; // Import the new client component
import ActasListLoading from './loading';

export default function ActasListPage() {
  const [allActas, setAllActas] = useState<(ActaData & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAllActas = useCallback(async () => {
    setLoading(true);
    const actas = await getActas();
    setAllActas(actas);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAllActas();
  }, [fetchAllActas]);

  return (
    <div className="w-full space-y-6">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            Listado de Actas y Programación
          </h1>
          <p className="text-sm text-muted-foreground">
            Consulta, edita o crea nuevas actas de mantenimiento.
          </p>
        </div>
        <Button asChild>
          <Link href="/crear-acta">
            <PlusCircle className="mr-2 h-4 w-4" /> Nueva Acta
          </Link>
        </Button>
      </header>
      
      {loading ? (
        <ActasListLoading />
      ) : (
        <ActasList actas={allActas} />
      )}
    </div>
  );
}
